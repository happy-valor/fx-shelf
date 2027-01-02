var e=`<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前数值，0～100，可 v-model */
    modelValue?: number
    /** 气泡中心到手柄中心的垂直距离，单位 px */
    bubbleOffset?: number
    /** 气泡最大倾斜角度，单位度 */
    tiltMax?: number
    /** 松开后气泡回正、淡出的过渡时长，单位 ms */
    settleDuration?: number
    /** 松开后气泡保持显示的延迟，单位 ms */
    hideDelay?: number
    /** 是否常驻显示气泡；关闭时只在拖动和松开后的短暂停留中显示 */
    alwaysShowBubble?: boolean
    /** 禁用：手柄不可拖动，气泡不出现，轨道和手柄降低对比度 */
    disabled?: boolean
  }>(),
  { modelValue: 0, bubbleOffset: 32, tiltMax: 14, settleDuration: 420, hideDelay: 900, alwaysShowBubble: false, disabled: false },
)
const emit = defineEmits<{ 'update:modelValue': [number] }>()

const root = ref<HTMLDivElement>()
const bubble = ref<HTMLDivElement>()
const bubbleTilt = ref<HTMLDivElement>()
const value = ref(clamp(props.modelValue))
const shown = ref(props.alwaysShowBubble)
const leaving = ref(false)
const dragging = ref(false)

// 弹簧状态只有 JS 自己读写，不放响应式里，避免每帧触发渲染
let frame = 0, timer = 0, width = 0, bubbleX = 0, bubbleV = 0
let tilt = 0, tiltV = 0, filtV = 0, lastX = 0, lastT = 0, pointerX = 0
let mq: MediaQueryList | null = null
let reduce = false
let onMqChange: (e: MediaQueryListEvent) => void = () => {}

function clamp(v: number) {
  return Math.min(100, Math.max(0, Math.round(v)))
}
// 轨道两端各留 12px 内边距，手柄中心的活动区间
const handleX = () => 12 + (width - 24) * (value.value / 100)

function startLoop() {
  if (frame || reduce) return
  lastT = performance.now()
  frame = requestAnimationFrame(tick)
}

function place() {
  const w = bubble.value?.offsetWidth ?? 40
  // 气泡水平位置限制在组件边界内，两端不溢出
  const left = Math.min(width - w - 2, Math.max(2, bubbleX - w / 2))
  if (bubble.value) bubble.value.style.transform = \`translateY(-50%) translateX(\${left}px)\`
  if (bubbleTilt.value) bubbleTilt.value.style.transform = \`rotate(\${tilt}deg)\`
}

function tick(now: number) {
  frame = 0
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000))
  lastT = now
  if (dragging.value) {
    // 手柄直接跟随指针：本帧先把缓存的指针位置落成数值
    value.value = clamp(((pointerX - 12) / (width - 24)) * 100)
    const x = handleX()
    // 逐帧速度经低通滤波（alpha 0.18），反向拖动时倾斜角平滑经过 0，不跳变
    filtV += 0.18 * ((x - lastX) / dt - filtV)
    tilt = Math.min(1, Math.max(-1, filtV / 700)) * props.tiltMax
    tiltV = 0
    lastX = x
  } else {
    // 松开后速度输入归零，倾斜角以 stiffness 320 / damping 26 的弹簧回正
    filtV = 0
    tiltV += (320 * -tilt - 26 * tiltV) * dt
    tilt += tiltV * dt
  }
  // 气泡以 stiffness 260 / damping 22 的弹簧跟随手柄，比手柄轻微滞后，形成拖拽惯性
  const hx = handleX()
  bubbleV += (260 * (hx - bubbleX) - 22 * bubbleV) * dt
  bubbleX += bubbleV * dt
  place()
  const settled = Math.abs(hx - bubbleX) < 0.3 && Math.abs(bubbleV) < 0.3 && Math.abs(tilt) < 0.2 && Math.abs(tiltV) < 0.2
  if (dragging.value || !settled) return startLoop()
  // 停下后归位收尾，循环自然终止，不留逐帧回调
  bubbleX = hx
  tilt = 0
  place()
}

// 数值位数变化时气泡宽度要能过渡：先按内容量出宽度，再写成 px 交给 CSS 过渡
async function remeasure() {
  await nextTick()
  const el = bubble.value
  if (!el) return
  el.style.width = 'max-content'
  el.style.width = \`\${el.offsetWidth}px\`
}

function applyStatic() {
  // 减弱动态：气泡不弹簧、不倾斜，直接贴在手柄上方
  bubbleX = handleX()
  tilt = 0
  place()
}

// 指针位置 → 数值（两端钳在轨道内边距内）
const posToValue = (px: number) => clamp(((px - 12) / (width - 24)) * 100)
const clampX = (px: number) => Math.min(width - 12, Math.max(12, px))

function onDown(e: PointerEvent) {
  if (props.disabled || !root.value) return
  root.value.setPointerCapture(e.pointerId)
  width = root.value.getBoundingClientRect().width
  pointerX = clampX(e.clientX - root.value.getBoundingClientRect().left)
  value.value = posToValue(pointerX)
  dragging.value = true
  bubbleX = lastX = handleX()
  bubbleV = tilt = tiltV = filtV = 0
  clearTimeout(timer)
  shown.value = true
  leaving.value = false
  if (reduce) applyStatic()
  else startLoop()
}

function onMove(e: PointerEvent) {
  if (!dragging.value || !root.value || props.disabled) return
  // 高频事件只记位置，真正应用合并到下一帧；移出组件也继续跟随，直到 pointerup
  pointerX = clampX(e.clientX - root.value.getBoundingClientRect().left)
  if (reduce) {
    value.value = posToValue(pointerX)
    applyStatic()
  }
}

function onUp() {
  if (!dragging.value) return
  dragging.value = false
  // 停留 hideDelay 后淡出；常驻时只回正不淡出
  if (!props.alwaysShowBubble) timer = window.setTimeout(() => { shown.value = false; leaving.value = true }, props.hideDelay)
  if (!reduce) startLoop()
}

function onKey(e: KeyboardEvent) {
  if (props.disabled) return
  const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
  const v = step ? value.value + step : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : null
  if (v === null) return
  e.preventDefault()
  value.value = clamp(v)
  // 键盘改值同样把气泡带到手柄上方
  if (reduce) applyStatic()
  else startLoop()
}

onMounted(async () => {
  width = root.value?.clientWidth ?? 0
  await remeasure()
  if (props.alwaysShowBubble) applyStatic()
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduce = mq.matches
  onMqChange = (e) => (reduce = e.matches)
  mq.addEventListener('change', onMqChange)
})
watch(value, (v) => {
  emit('update:modelValue', v)
  remeasure()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  clearTimeout(timer)
  mq?.removeEventListener('change', onMqChange)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-rbs"
    :class="{ 'fx-rbs--dragging': dragging, 'fx-rbs--off': disabled }"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <div class="fx-rbs__track" aria-hidden="true"></div>
    <div class="fx-rbs__fill" aria-hidden="true" :style="{ width: \`calc(12px + (100% - 24px) * \${value / 100})\` }"></div>
    <button
      type="button"
      class="fx-rbs__handle"
      role="slider"
      aria-label="数值"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="value"
      :aria-valuetext="\`\${value}%\`"
      :aria-disabled="disabled"
      :style="{ left: \`calc(12px + (100% - 24px) * \${value / 100})\` }"
      @keydown="onKey"
    ></button>
    <div
      ref="bubble"
      class="fx-rbs__bubble"
      :class="{ 'fx-rbs__bubble--shown': shown || props.alwaysShowBubble, 'fx-rbs__bubble--leaving': leaving && !props.alwaysShowBubble }"
      :style="{ top: \`calc(50% - \${bubbleOffset}px)\` }"
      aria-hidden="true"
    >
      <div class="fx-rbs__anim" :style="{ transitionDuration: \`\${shown || props.alwaysShowBubble ? 180 : settleDuration}ms\` }">
        <div ref="bubbleTilt" class="fx-rbs__tilt"><span class="fx-rbs__text">{{ value }}%</span></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-rbs { position: relative; width: 100%; max-width: 100%; height: 88px; touch-action: none; cursor: pointer; }
.fx-rbs__track { position: absolute; left: 0; right: 0; top: 50%; height: 6px; transform: translateY(-50%); border-radius: 999px; background: var(--fx-line, #d9dce1); }
.fx-rbs__fill { position: absolute; left: 0; top: 50%; height: 6px; transform: translateY(-50%); border-radius: 999px; background: var(--fx-accent, #e5482d); transition: width 0.12s cubic-bezier(0.22, 1, 0.36, 1); }
.fx-rbs__handle {
  position: absolute; top: 50%; width: 24px; height: 24px; padding: 0;
  transform: translate(-50%, -50%); border: 2px solid var(--fx-accent, #e5482d); border-radius: 50%;
  background: var(--fx-surface, #fff); box-shadow: 0 1px 4px rgb(0 0 0 / 0.15); cursor: grab;
  transition: left 0.12s cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-rbs--dragging .fx-rbs__handle { cursor: grabbing; }
.fx-rbs--dragging .fx-rbs__handle, .fx-rbs--dragging .fx-rbs__fill { transition: none; }
.fx-rbs__handle:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 3px; }
.fx-rbs--off { cursor: default; opacity: 0.45; }
.fx-rbs--off .fx-rbs__handle { cursor: not-allowed; }
.fx-rbs__bubble {
  position: absolute; left: 0; transform: translateY(-50%); pointer-events: none;
  transition-property: width;
  transition-duration: 0.16s;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-rbs__anim { opacity: 0; transform: translateY(6px) scale(0.92); transition-property: opacity, transform; transition-duration: 0.18s; transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
.fx-rbs__bubble--shown .fx-rbs__anim { opacity: 1; transform: translateY(0) scale(1); }
.fx-rbs__bubble--leaving .fx-rbs__anim { opacity: 0; transform: translateY(-6px) scale(0.96); }
.fx-rbs__tilt {
  position: relative; padding: 4px 10px; border-radius: 8px;
  background: var(--fx-ink, #16181d); color: var(--fx-surface, #fff);
  font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap;
}
.fx-rbs__tilt::after {
  content: ''; position: absolute; left: 50%; bottom: -4px; width: 8px; height: 8px;
  transform: translateX(-50%) rotate(45deg); border-radius: 2px; background: var(--fx-ink, #16181d);
}
@media (prefers-reduced-motion: reduce) {
  .fx-rbs__fill, .fx-rbs__handle, .fx-rbs__bubble, .fx-rbs__anim { transition: none; }
}
</style>
`;export{e as default};