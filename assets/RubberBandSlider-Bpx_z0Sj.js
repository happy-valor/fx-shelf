var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前值，支持 v-model；拖出边界时数值只被限制在 min/max 内 */
    modelValue?: number
    /** 滑块最小值，也是左端点 */
    min?: number
    /** 滑块最大值，也是右端点 */
    max?: number
    /** 拖出端点后的阻尼，0.2 更硬，0.8 更软 */
    rubberFactor?: number
    /** 端点外最大拉伸像素距离，防止拖出过远 */
    maxOvershoot?: number
  }>(),
  { modelValue: 60, min: 0, max: 100, rubberFactor: 0.45, maxOvershoot: 26 },
)

const emit = defineEmits<{ 'update:modelValue': [number] }>()

const trackEl = ref<HTMLDivElement>()
const handleEl = ref<HTMLDivElement>()

const trackW = ref(0)
const visualPx = ref(0)
const bouncing = ref(false)

let rectLeft = 0, pointerId: number | null = null, lastX = 0, frame = 0, bounceTimer = 0, reduced = false
let ro: ResizeObserver | null = null

function measure() {
  const r = trackEl.value?.getBoundingClientRect()
  if (!r) return
  rectLeft = r.left
  trackW.value = r.width
}

function valueToPx(v: number) {
  const span = props.max - props.min
  if (span <= 0 || trackW.value <= 0) return 0
  const c = Math.min(Math.max(v, props.min), props.max)
  return ((c - props.min) / span) * trackW.value
}

function applyPointer(clientX: number) {
  const x = clientX - rectLeft
  // 越过端点：超出距离按阻尼压缩，且不超过 maxOvershoot
  if (x < 0) visualPx.value = Math.max(x * props.rubberFactor, -props.maxOvershoot)
  else if (x > trackW.value)
    visualPx.value = Math.min(trackW.value + (x - trackW.value) * props.rubberFactor, trackW.value + props.maxOvershoot)
  else visualPx.value = x
  const span = props.max - props.min
  if (span <= 0) return
  const c = Math.min(Math.max(x, 0), trackW.value)
  const v = Math.round(props.min + (c / trackW.value) * span)
  if (v !== props.modelValue) emit('update:modelValue', v)
}

function onPointerDown(e: PointerEvent) {
  // 多指按下时只认第一个，其余忽略
  if (pointerId !== null) return
  pointerId = e.pointerId
  measure()
  window.clearTimeout(bounceTimer)
  if (bouncing.value) {
    // 回弹中再按下：读当前视觉位置接手，不让手柄先跳回端点
    const hr = handleEl.value?.getBoundingClientRect()
    if (hr) visualPx.value = hr.left + hr.width / 2 - rectLeft
    bouncing.value = false
  }
  // 不 preventDefault：让浏览器顺带聚焦 input，键盘路径不用另接
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  applyPointer(e.clientX)
}

function onPointerMove(e: PointerEvent) {
  if (e.pointerId !== pointerId) return
  lastX = e.clientX
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    applyPointer(lastX)
  })
}

function onPointerUp(e: PointerEvent) {
  if (e.pointerId !== pointerId) return
  pointerId = null
  const target = visualPx.value < 0 ? 0 : visualPx.value > trackW.value ? trackW.value : null
  if (target === null) return
  bouncing.value = true
  visualPx.value = target
  // 定时器只负责摘掉过渡类，取得比 CSS 时长略长，摘早了会跳变
  bounceTimer = window.setTimeout(() => (bouncing.value = false), reduced ? 160 : 420)
}

function onRangeInput(e: Event) {
  // 键盘方向键走原生 range，落到同一套视觉
  const v = Number((e.target as HTMLInputElement).value)
  if (v !== props.modelValue) emit('update:modelValue', v)
  window.clearTimeout(bounceTimer)
  bouncing.value = false
  visualPx.value = valueToPx(v)
}

const fillPx = computed(() => Math.min(Math.max(visualPx.value, 0), trackW.value))

const stretch = computed(() => {
  if (visualPx.value < 0)
    return { left: \`\${visualPx.value}px\`, width: \`\${-visualPx.value}px\` }
  if (visualPx.value > trackW.value)
    return { left: \`\${trackW.value}px\`, width: \`\${visualPx.value - trackW.value}px\` }
  return { left: '0px', width: '0px' }
})

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  measure()
  visualPx.value = valueToPx(props.modelValue)
  // 宽度变化后旧端点作废：取消进行中的回弹，按当前值重新定位
  ro = new ResizeObserver(() => {
    measure()
    window.clearTimeout(bounceTimer)
    bouncing.value = false
    visualPx.value = valueToPx(props.modelValue)
  })
  ro.observe(trackEl.value!)
})

onBeforeUnmount(() => {
  ro?.disconnect()
  window.clearTimeout(bounceTimer)
  cancelAnimationFrame(frame)
})
<\/script>

<template>
  <div class="fx-rbs">
    <div ref="trackEl" class="fx-rbs__track">
      <div class="fx-rbs__fill" :style="{ width: \`\${fillPx}px\` }"></div>
      <div
        class="fx-rbs__stretch"
        :class="{ 'is-bouncing': bouncing }"
        :style="stretch"
      ></div>
      <div
        ref="handleEl"
        class="fx-rbs__handle"
        :class="{ 'is-bouncing': bouncing }"
        :style="{ transform: \`translateX(\${visualPx}px)\` }"
      ></div>
      <input
        class="fx-rbs__input"
        type="range"
        :min="min"
        :max="max"
        :value="Math.round(modelValue)"
        aria-label="滑块"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @input="onRangeInput"
      />
    </div>
    <span class="fx-rbs__value">{{ Math.round(modelValue) }}</span>
  </div>
</template>

<style scoped>
.fx-rbs {
  display: flex;
  align-items: center;
  gap: 28px; /* 右边留出拉伸的空间，别压到数字 */
  min-width: 0;
  color: var(--fx-ink, #16181d);
}
.fx-rbs__track {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 4px;
  border-radius: 2px;
  background: var(--fx-line, #d9dce1);
}
.fx-rbs__fill {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  border-radius: 1px;
  background: var(--fx-accent, #e5482d);
}
.fx-rbs__stretch {
  position: absolute;
  top: 0;
  height: 100%;
  border-radius: 1px;
  background: var(--fx-accent, #e5482d);
}
.fx-rbs__handle {
  position: absolute;
  left: -9px;
  top: calc(50% - 9px);
  width: 18px;
  height: 18px;
  border: 2px solid var(--fx-accent, #e5482d);
  box-sizing: border-box;
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.15);
}
.fx-rbs__input {
  position: absolute;
  left: -9px;
  top: -11px;
  width: calc(100% + 18px);
  height: 24px;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  opacity: 0;
  cursor: grab;
  touch-action: none;
}
.fx-rbs__input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 0;
  height: 0;
}
.fx-rbs__input::-moz-range-thumb {
  width: 0;
  height: 0;
  border: 0;
}
.fx-rbs__value {
  min-width: 2.5em;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.fx-rbs__track:has(.fx-rbs__input:focus-visible) .fx-rbs__handle {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--fx-accent, #e5482d) 35%, transparent);
}
.fx-rbs__handle.is-bouncing {
  transition: transform 380ms cubic-bezier(0.16, 1, 0.3, 1);
}
.fx-rbs__stretch.is-bouncing {
  transition: left 380ms cubic-bezier(0.16, 1, 0.3, 1), width 380ms cubic-bezier(0.16, 1, 0.3, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-rbs__handle.is-bouncing { transition: transform 120ms linear; }
  .fx-rbs__stretch.is-bouncing { transition: left 120ms linear, width 120ms linear; }
}
</style>
`;export{e as default};