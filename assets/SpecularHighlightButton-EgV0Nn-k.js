var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 高光跟随指针的阻尼系数，越大移动越慢、越有惯性 */
    damping?: number
    /** 高光随指针左右倾斜的最大角度，单位为 deg */
    tilt?: number
    /** 高光带宽度占按钮宽度的比例 */
    width?: number
    /** 高光峰值强度，0 到 1 */
    intensity?: number
    /** 指针离开后高光回到默认状态的时长，单位为 ms */
    idleReturn?: number
  }>(),
  { damping: 0.14, tilt: 12, width: 0.28, intensity: 0.45, idleReturn: 420 },
)

// 静止态：中心在宽度 50%、高度 38%，角度 0，强度是峰值的 35%
const IDLE = { x: 0.5, y: 0.38, tilt: 0, str: 0.35 }

const root = ref<HTMLButtonElement>()
// 全部用 0～1 的相对坐标存，按钮缩放后位置自动按比例保持，不必重算像素范围
const cur = { ...IDLE }
const target = { ...IDLE }
let mode: 'idle' | 'follow' | 'return' = 'idle'
let frame = 0
let last = 0
let retStart = 0
const from = { ...IDLE }

let reduce: MediaQueryList | null = null

function apply() {
  const el = root.value
  if (!el) return
  el.style.setProperty('--fx-spec-x', \`\${cur.x * 100}%\`)
  el.style.setProperty('--fx-spec-y', \`\${cur.y * 100}%\`)
  el.style.setProperty('--fx-spec-tilt', \`\${cur.tilt}deg\`)
  el.style.setProperty('--fx-spec-str', \`\${cur.str}\`)
}

function tick(now: number) {
  frame = 0
  const dt = Math.min(64, now - last)
  last = now
  if (mode === 'return') {
    // 归位按 idleReturn 走 ease-out，中途被重新进入会切到 follow，从当前值继续
    const p = Math.min(1, (now - retStart) / Math.max(1, props.idleReturn))
    const e = 1 - (1 - p) ** 3
    cur.x = from.x + (IDLE.x - from.x) * e
    cur.y = from.y + (IDLE.y - from.y) * e
    cur.tilt = from.tilt + (IDLE.tilt - from.tilt) * e
    cur.str = from.str + (IDLE.str - from.str) * e
  } else {
    // damping 当时间常数用（秒），越大每帧走得越少，停下后自然收敛
    const k = 1 - Math.exp(-dt / Math.max(0.02, props.damping) / 1000)
    cur.x += (target.x - cur.x) * k
    cur.y += (target.y - cur.y) * k
    cur.tilt += (target.tilt - cur.tilt) * k
    cur.str += (target.str - cur.str) * k
  }
  apply()
  const still = Math.abs(cur.x - target.x) + Math.abs(cur.y - target.y) + Math.abs(cur.tilt - target.tilt) + Math.abs(cur.str - target.str) < 0.002
  const done = mode === 'return' ? cur.x === IDLE.x && cur.y === IDLE.y : still
  if (!done) frame = requestAnimationFrame(tick)
}

function run() {
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function onMove(e: PointerEvent) {
  const el = root.value
  // 禁用态由外层传入的 disabled 属性落在 button 上，这里读原生状态，不新增参数
  if (!el || el.disabled || e.pointerType === 'touch') return
  const r = el.getBoundingClientRect()
  const nx = (e.clientX - r.left) / r.width
  const ny = (e.clientY - r.top) / r.height
  target.x = nx
  target.y = ny
  target.tilt = props.tilt * Math.max(-1, Math.min(1, (nx - 0.5) / 0.5))
  // 离中心越远越暗，到边缘降到峰值的 40%
  target.str = 1 - 0.6 * Math.min(1, Math.hypot((nx - 0.5) / 0.5, (ny - 0.5) / 0.5))
  if (reduce?.matches) {
    // 减弱动态：不做阻尼，直接定位，高光还在但不自己动
    Object.assign(cur, target)
    apply()
    return
  }
  mode = 'follow'
  run()
}

function onLeave() {
  if (reduce?.matches) {
    Object.assign(cur, IDLE)
    apply()
    mode = 'idle'
    return
  }
  Object.assign(from, cur)
  Object.assign(target, IDLE)
  mode = 'return'
  retStart = performance.now()
  run()
}

onMounted(() => {
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
})

onBeforeUnmount(() => cancelAnimationFrame(frame))
<\/script>

<template>
  <button
    ref="root"
    type="button"
    class="fx-spec"
    :style="{ '--fx-spec-w': width, '--fx-spec-int': intensity }"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <span class="fx-spec__band" aria-hidden="true"></span>
    <span class="fx-spec__label"><slot /></span>
  </button>
</template>

<style scoped>
.fx-spec {
  position: relative;
  max-width: 100%;
  padding: 20px 44px;
  border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 70%, var(--fx-surface, #fff));
  border-radius: 14px;
  /* 抛光金属底：上下两层深浅都从文字色和底色混出来 */
  background:
    linear-gradient(to bottom, color-mix(in srgb, var(--fx-surface, #fff) 16%, var(--fx-ink, #16181d)), var(--fx-ink, #16181d)),
    var(--fx-ink, #16181d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-size: 20px;
  font-weight: 600;
  cursor: pointer;
  overflow: hidden;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--fx-surface, #fff) 22%, transparent),
    0 6px 16px rgb(0 0 0 / 0.22);
}
.fx-spec__band {
  position: absolute;
  top: var(--fx-spec-y, 38%);
  left: var(--fx-spec-x, 50%);
  width: calc(var(--fx-spec-w, 0.28) * 100%);
  height: 220%;
  transform: translate(-50%, -50%) rotate(var(--fx-spec-tilt, 0deg));
  /* 高光只用底色调亮的浅色，不引入第二种颜色 */
  background: linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--fx-surface, #fff) 88%, transparent) 50%, transparent 100%);
  mask: linear-gradient(to bottom, transparent, #000 32%, #000 68%, transparent);
  opacity: calc(var(--fx-spec-int, 0.45) * var(--fx-spec-str, 0.35) * var(--fx-spec-dim, 1));
  pointer-events: none;
}
.fx-spec__label {
  position: relative;
}
.fx-spec:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-spec:disabled {
  --fx-spec-dim: 0.5;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .fx-spec__band {
    /* 阻尼跟随已由 JS 关掉，这里确保没有任何过渡让静止的高光看起来在动 */
    transition: none;
  }
}
</style>
`;export{e as default};