var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 初始分割位置，0-100，表示左侧前图占比 */
    initialPosition?: number
    /** 键盘左右方向键每次移动的百分比 */
    keyboardStep?: number
    /** 允许拖动到的最小百分比 */
    minPosition?: number
    /** 允许拖动到的最大百分比 */
    maxPosition?: number
    /** 手柄直径，单位 px */
    handleSize?: number
  }>(),
  { initialPosition: 50, keyboardStep: 4, minPosition: 5, maxPosition: 95, handleSize: 36 },
)

// min 大于 max 时拖动区间是空的，退回默认 5/95
const low = props.minPosition <= props.maxPosition ? props.minPosition : 5
const high = props.minPosition <= props.maxPosition ? props.maxPosition : 95
const clamp = (v: number) => Math.min(Math.max(v, low), high)

const root = ref<HTMLDivElement>()
const pos = ref(clamp(props.initialPosition))
const width = ref(0)
const dragging = ref(false)
const dur = ref(0)
let reduce: MediaQueryList | null = null
let ro: ResizeObserver | null = null
let frame = 0

// 贴边时手柄中心挪进 [hs/2, width-hs/2] 不被裁掉，分割线本身仍停在真实位置
const shift = computed(() => {
  const half = props.handleSize / 2
  if (width.value < half * 2) return 0
  const px = (pos.value / 100) * width.value
  return Math.min(Math.max(px, half), width.value - half) - px
})

function moveTo(clientX: number) {
  const el = root.value
  if (!el) return
  const r = el.getBoundingClientRect()
  if (!r.width) return // 隐藏或零宽时不算，避免 NaN
  pos.value = clamp(((clientX - r.left) / r.width) * 100)
}

function onDown(e: PointerEvent) {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  dragging.value = true
  dur.value = 0 // 拖动期间没有过渡，图贴着指针走
  moveTo(e.clientX)
}

function onMove(e: PointerEvent) {
  if (!dragging.value) return
  const x = e.clientX
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => moveTo(x))
}

function onUp() {
  dragging.value = false
}

function setDur(ms: number) {
  // JS 驱动的过渡时长也要看系统的「减弱动态效果」
  dur.value = reduce?.matches ? 0 : ms
}

function onKey(e: KeyboardEvent) {
  const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!dir) return
  e.preventDefault()
  setDur(220) // 连续按键时过渡从中断处追向最新目标
  pos.value = clamp(pos.value + dir * props.keyboardStep)
}

function onReset() {
  setDur(260)
  pos.value = clamp(props.initialPosition)
}

onMounted(() => {
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  width.value = root.value?.clientWidth ?? 0
  ro = new ResizeObserver(() => {
    width.value = root.value?.clientWidth ?? 0
  })
  if (root.value) ro.observe(root.value)
})

onBeforeUnmount(() => {
  ro?.disconnect()
  cancelAnimationFrame(frame)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-split"
    :class="{ 'fx-split--drag': dragging }"
    :style="{ '--pos': \`\${pos}%\`, '--shift': \`\${shift}px\`, '--dur': \`\${dur}ms\`, '--hs': \`\${handleSize}px\` }"
  >
    <div v-for="v in ['before', 'after']" :key="v" class="fx-split__scene" :class="\`fx-split__scene--\${v}\`" aria-hidden="true">
      <span class="fx-split__sun" />
      <span class="fx-split__hill fx-split__hill--far" />
      <span class="fx-split__hill fx-split__hill--near" />
      <span class="fx-split__grain" />
    </div>
    <div class="fx-split__divider" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
      <button
        type="button"
        class="fx-split__handle"
        :aria-label="\`对比分割线，当前左侧原图占 \${Math.round(pos)}%，可用左右方向键调整\`"
        @pointerdown.stop="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @keydown="onKey"
        @dblclick="onReset"
      />
    </div>
  </div>
</template>

<style scoped>
.fx-split {
  position: relative;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
}
.fx-split__scene {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--sky);
}
/* 同一张风景画两套色调：前图低对比灰阶带噪点，后图对比强、局部强调色高光 */
.fx-split__scene--before {
  --sky: linear-gradient(to bottom, color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff)), color-mix(in srgb, var(--fx-ink, #16181d) 11%, var(--fx-surface, #fff)));
  --sun: color-mix(in srgb, var(--fx-ink, #16181d) 7%, var(--fx-surface, #fff));
  --hill-far: color-mix(in srgb, var(--fx-line, #d9dce1) 85%, var(--fx-surface, #fff));
  --hill-near: color-mix(in srgb, var(--fx-line, #d9dce1) 55%, var(--fx-surface, #fff));
  --grain: radial-gradient(color-mix(in srgb, var(--fx-ink, #16181d) 9%, transparent) 1px, transparent 1.6px);
}
.fx-split__scene--after {
  clip-path: inset(0 0 0 var(--pos));
  transition: clip-path var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1);
  --sky: linear-gradient(to bottom, color-mix(in srgb, var(--fx-ink, #16181d) 2%, var(--fx-surface, #fff)) 38%, color-mix(in srgb, var(--fx-accent, #e5482d) 13%, var(--fx-surface, #fff)) 60%, color-mix(in srgb, var(--fx-ink, #16181d) 9%, var(--fx-surface, #fff)));
  --sun: var(--fx-accent, #e5482d);
  --ring: 0 0 0 6px color-mix(in srgb, var(--fx-accent, #e5482d) 22%, transparent);
  --hill-far: color-mix(in srgb, var(--fx-ink, #16181d) 30%, var(--fx-surface, #fff));
  --hill-near: color-mix(in srgb, var(--fx-ink, #16181d) 55%, var(--fx-surface, #fff));
}
.fx-split__sun {
  position: absolute;
  top: 13%;
  left: 66%;
  width: 12%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--sun);
  box-shadow: var(--ring, 0 0 0 0 transparent);
}
.fx-split__hill--far {
  position: absolute;
  inset: 26% 0 22%;
  clip-path: polygon(0 100%, 0 62%, 18% 16%, 36% 55%, 55% 22%, 74% 58%, 100% 32%, 100% 100%);
  background: var(--hill-far);
}
.fx-split__hill--near {
  position: absolute;
  inset: 44% 0 14%;
  clip-path: polygon(0 100%, 0 40%, 26% 2%, 50% 44%, 72% 12%, 100% 44%, 100% 100%);
  background: var(--hill-near);
}
.fx-split__grain {
  position: absolute;
  inset: 0;
  background: var(--grain, none) 0 0 / 5px 5px;
}
.fx-split__divider {
  position: absolute;
  inset: 0 auto 0 var(--pos);
  width: 2px;
  transform: translateX(-50%);
  background: color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-surface, #fff));
  cursor: ew-resize;
  touch-action: none;
  transition:
    left var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1),
    width 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
/* 把 2px 的中线撑成可抓的点击区 */
.fx-split__divider::before {
  content: '';
  position: absolute;
  inset: 0 -10px;
}
.fx-split--drag .fx-split__divider { width: 3px; }
.fx-split__handle {
  position: absolute;
  top: 50%;
  left: calc(50% + var(--shift));
  width: var(--hs);
  height: var(--hs);
  margin: calc(var(--hs) / -2);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 28%, var(--fx-surface, #fff));
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.16);
  cursor: ew-resize;
  touch-action: none;
  transition:
    left var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fx-split__handle::before,
.fx-split__handle::after {
  content: '';
  width: 7px;
  height: 7px;
  transform: rotate(-45deg);
  border: 0 solid color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-split__handle::before { border-width: 1.5px 0 0 1.5px; }
.fx-split__handle::after { border-width: 0 1.5px 1.5px 0; }
.fx-split__handle:hover {
  transform: scale(1.05);
  transition:
    left var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 120ms ease-out,
    box-shadow 120ms ease-out;
}
.fx-split--drag .fx-split__handle {
  transform: scale(1.12);
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.3);
}
.fx-split__handle:focus-visible { outline: 2px solid var(--fx-line, #d9dce1); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .fx-split__scene--after,
  .fx-split__divider,
  .fx-split__handle,
  .fx-split__handle:hover { transition-property: none; }
}
</style>
`;export{e as default};