var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 虚线边框沿周长流动的速度，单位 px/s */
    borderDashSpeed?: number
    /** 悬停时上传图标向上抬起的距离，单位 px */
    iconLift?: number
    /** 虚线边框的线段与间隔，CSS dasharray 字符串 */
    dashPattern?: string
    /** 上传区圆角半径，单位 px */
    radius?: number
  }>(),
  { borderDashSpeed: 12, iconLift: 10, dashPattern: '8 8', radius: 12 },
)

const rect = ref<SVGRectElement>()
const hoverIn = ref(false)
const focusIn = ref(false)

let active = false
// 速度单独存，不直接读写 dashoffset 反推：快速进出时速度从当前值连续过渡，不跳变
let speed = 0
let offset = 0
let last = 0
let frame = 0
let reduceQuery: MediaQueryList

// 速度升到 / 降到目标值都按这段时长线性过渡（规格要求离开时 420ms 衰减到 0）
const RAMP_MS = 420

function tick(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  const target = active && !reduceQuery.matches ? props.borderDashSpeed : 0
  const step = (props.borderDashSpeed / RAMP_MS) * 1000 * dt
  speed = target > speed ? Math.min(target, speed + step) : Math.max(target, speed - step)
  // 减小 dashoffset 让线段沿矩形路径顺时针移动；停下时停在当前位置，不跳回 0
  offset -= speed * dt
  rect.value?.style.setProperty('stroke-dashoffset', String(offset))
  if (speed > 0) frame = requestAnimationFrame(tick)
  else frame = 0
}

function start() {
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function syncActive() {
  const next = hoverIn.value || focusIn.value
  if (next === active) return
  active = next
  if (active) start()
}

function onEnter(e: PointerEvent) {
  // 触屏没有真正的悬停，保持默认静止
  if (e.pointerType === 'touch') return
  hoverIn.value = true
  syncActive()
}

function onLeave() {
  hoverIn.value = false
  syncActive()
}

function onBlur() {
  focusIn.value = false
  syncActive()
}

function onFocus(e: FocusEvent) {
  // 键盘聚焦走和悬停等价的效果路径；鼠标点击聚焦不触发
  focusIn.value = (e.currentTarget as HTMLElement).matches(':focus-visible')
  syncActive()
}

onMounted(() => {
  reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
})

onBeforeUnmount(() => cancelAnimationFrame(frame))
<\/script>

<template>
  <button
    type="button"
    class="fx-drop"
    :class="{ 'is-active': hoverIn || focusIn }"
    :style="{ '--lift': \`\${iconLift}px\`, '--radius': \`\${radius}px\` }"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @focus="onFocus"
    @blur="onBlur"
  >
    <!-- 边框用 SVG rect 画，CSS 的 dashed 边框没法让虚线沿线跑 -->
    <svg class="fx-drop__border" aria-hidden="true">
      <rect ref="rect" :rx="radius" :ry="radius" :stroke-dasharray="dashPattern" />
    </svg>
    <svg class="fx-drop__icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M24 31V11M15 19l9-9 9 9"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M8 29v7a5 5 0 0 0 5 5h22a5 5 0 0 0 5-5v-7"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
      />
    </svg>
    <span class="fx-drop__text"><slot /></span>
  </button>
</template>

<style scoped>
.fx-drop {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 120px;
  padding: 24px 28px;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--radius, 12px);
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
}
.fx-drop__border {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.fx-drop__border rect {
  x: 1px;
  y: 1px;
  width: calc(100% - 2px);
  height: calc(100% - 2px);
  fill: none;
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 40%, var(--fx-surface, #fff));
  stroke-width: 2;
}
.fx-drop__icon {
  width: 44px;
  height: 44px;
  /* 默认（落回）用 260ms ease-out，激活时换 220ms 曲线 */
  transition: transform 0.26s ease-out;
}
.fx-drop.is-active .fx-drop__icon {
  transform: translateY(calc(-1 * var(--lift, 10px)));
  transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-drop__text {
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-drop:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  /* 流动由 matchMedia 在 JS 里取消；抬起只保留位置变化，不做过渡 */
  .fx-drop__icon,
  .fx-drop.is-active .fx-drop__icon {
    transition: none;
  }
}
</style>
`;export{e as default};