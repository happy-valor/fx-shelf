var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 色相环直径，单位 px */
    size?: number
    /** 拖动手柄直径，单位 px */
    handleSize?: number
    /** 松手后吸附角度步长，单位度；0 表示不吸附 */
    snapStep?: number
    /** 松手吸附和预览色回缩的过渡时长，单位 ms */
    transitionMs?: number
  }>(),
  { size: 160, handleSize: 18, snapStep: 15, transitionMs: 180 },
)

// 不封顶累计的角：355°→5° 时记成 355→365，过零点是继续转动而不是反向回卷
const angle = ref(0)
const dragging = ref(false)
const root = ref<HTMLDivElement>()
let frame = 0
let pending: { x: number; y: number } | null = null

// 环太小时手柄和预览色块会叠在一起，按比例自动缩小
const effSize = computed(() => Math.max(88, props.size))
const ringW = computed(() => Math.round(effSize.value * 0.2))
const handle = computed(() => Math.round(Math.min(props.handleSize, effSize.value * 0.16)))
const preview = computed(() => effSize.value - ringW.value * 2 - 8)
const bandR = computed(() => (effSize.value - ringW.value) / 2)

// snapStep 大于 360 按 360 处理，避免吸附算不出落点；0 表示不吸附
const step = computed(() => (props.snapStep <= 0 ? 0 : Math.min(props.snapStep, 360)))
const hue = computed(() => ((Math.round(angle.value) % 360) + 360) % 360)

function onDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  dragging.value = true
  root.value?.setPointerCapture(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!dragging.value) return
  pending = { x: e.clientX, y: e.clientY }
  // 一帧只算一次角度，快速拖动时预览色不闪烁
  if (!frame) frame = requestAnimationFrame(applyPending)
}

function applyPending() {
  frame = 0
  const el = root.value
  if (!pending || !el) return
  const r = el.getBoundingClientRect()
  const dx = pending.x - (r.left + r.width / 2)
  const dy = pending.y - (r.top + r.height / 2)
  if (Math.hypot(dx, dy) < 6) return // 太靠近圆心时角度无意义，保持上一角
  const at = (Math.atan2(dy, dx) * 180) / Math.PI + 90 // 0° 在正上方，顺时针为正
  let delta = at - angle.value
  delta = ((((delta % 360) + 360) % 360) + 540) % 360 - 180 // 走最短方向
  angle.value += delta
}

function onUp() {
  dragging.value = false
  if (step.value > 0) angle.value = Math.round(angle.value / step.value) * step.value
}

function onKey(e: KeyboardEvent) {
  const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
  if (!dir) return
  e.preventDefault()
  angle.value += dir * (step.value || 1)
}

onBeforeUnmount(() => cancelAnimationFrame(frame))
<\/script>

<template>
  <div
    ref="root"
    class="fx-hrp"
    :class="{ 'is-dragging': dragging }"
    :style="{
      width: effSize + 'px',
      height: effSize + 'px',
      '--fx-hrp-handle': handle + 'px',
      '--fx-hrp-ringw': ringW + 'px',
      '--fx-hrp-preview': preview + 'px',
      '--fx-hrp-band': bandR + 'px',
      '--fx-hrp-dur': transitionMs + 'ms',
      '--fx-hrp-hue': String(hue),
    }"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <span class="fx-hrp__ring" aria-hidden="true"></span>
    <span class="fx-hrp__preview" aria-hidden="true"></span>
    <span class="fx-hrp__dial" :style="{ transform: \`rotate(\${angle}deg)\` }">
      <span class="fx-hrp__marker" aria-hidden="true"></span>
      <button
        type="button"
        class="fx-hrp__handle"
        role="slider"
        aria-label="品牌色色相"
        :aria-valuenow="hue"
        aria-valuemin="0"
        aria-valuemax="359"
        :aria-valuetext="\`色相 \${hue} 度\`"
        @keydown="onKey"
      ></button>
    </span>
  </div>
</template>

<style scoped>
.fx-hrp {
  position: relative;
  flex: none;
  touch-action: none; /* 触摸按住拖动时不带动页面滚动 */
  cursor: grab;
}
.fx-hrp.is-dragging {
  cursor: grabbing;
}
.fx-hrp__ring,
.fx-hrp__preview,
.fx-hrp__dial,
.fx-hrp__marker {
  position: absolute;
  border-radius: 50%;
}
.fx-hrp__ring {
  inset: 0;
  background: conic-gradient(
    in oklch,
    oklch(from var(--fx-accent, #e5482d) l c calc(h + 0)) 0deg,
    oklch(from var(--fx-accent, #e5482d) l c calc(h + 90)) 90deg,
    oklch(from var(--fx-accent, #e5482d) l c calc(h + 180)) 180deg,
    oklch(from var(--fx-accent, #e5482d) l c calc(h + 270)) 270deg,
    oklch(from var(--fx-accent, #e5482d) l c calc(h + 360)) 360deg
  );
  /* closest-side 让 100% 正好等于半径，挖出的才是环带而不是整块扇形 */
  -webkit-mask: radial-gradient(circle closest-side, transparent calc(100% - var(--fx-hrp-ringw, 32px)), #000 calc(100% - var(--fx-hrp-ringw, 32px)));
  mask: radial-gradient(circle closest-side, transparent calc(100% - var(--fx-hrp-ringw, 32px)), #000 calc(100% - var(--fx-hrp-ringw, 32px)));
}
.fx-hrp__preview {
  top: 50%;
  left: 50%;
  width: var(--fx-hrp-preview, 96px);
  height: var(--fx-hrp-preview, 96px);
  translate: -50% -50%;
  background-color: oklch(from var(--fx-accent, #e5482d) l c calc(h + var(--fx-hrp-hue, 0)));
  border: 1px solid var(--fx-line, #d9dce1); /* 强调色饱和度很低时也要看出边界 */
  box-shadow: 0 4px 14px rgb(0 0 0 / 0.18);
  transform: scale(1);
  transition: background-color var(--fx-hrp-dur, 180ms) ease-out, transform var(--fx-hrp-dur, 180ms) ease-out;
}
.fx-hrp.is-dragging .fx-hrp__preview {
  transition-duration: 0ms, 0ms; /* 拖动中实时跟手，过渡只用于松手吸附 */
  transform: scale(1.06);
}
.fx-hrp__dial {
  inset: 0;
  transition: transform var(--fx-hrp-dur, 180ms) ease-out;
}
.fx-hrp.is-dragging .fx-hrp__dial {
  transition-duration: 0ms;
}
.fx-hrp__marker {
  inset: 0;
  /* 靠近手柄的一小段弧加深，作为当前角度标记 */
  background: conic-gradient(
    from -16deg,
    transparent 0deg 4deg,
    color-mix(in srgb, var(--fx-ink, #16181d) 34%, transparent) 16deg,
    transparent 28deg 360deg
  );
  /* closest-side 让 100% 正好等于半径，挖出的才是环带而不是整块扇形 */
  -webkit-mask: radial-gradient(circle closest-side, transparent calc(100% - var(--fx-hrp-ringw, 32px)), #000 calc(100% - var(--fx-hrp-ringw, 32px)));
  mask: radial-gradient(circle closest-side, transparent calc(100% - var(--fx-hrp-ringw, 32px)), #000 calc(100% - var(--fx-hrp-ringw, 32px)));
}
.fx-hrp__handle {
  position: absolute;
  top: 50%;
  left: 50%;
  width: var(--fx-hrp-handle, 18px);
  height: var(--fx-hrp-handle, 18px);
  padding: 0;
  border: 2px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.25);
  cursor: grab;
  transform: translate(-50%, -50%) translateY(calc(-1 * var(--fx-hrp-band, 64px)));
}
.fx-hrp__handle:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-hrp__preview,
  .fx-hrp__dial {
    transition: none;
  }
  .fx-hrp.is-dragging .fx-hrp__preview {
    transform: none;
  }
}
</style>
`;export{e as default};