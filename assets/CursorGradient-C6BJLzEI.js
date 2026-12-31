var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 跟随滞后系数，0.02 到 0.4，越小越拖沓 */
    follow?: number
    /** 光斑基础直径 px */
    size?: number
    /** 移动时最大不透明度 */
    intensity?: number
    /** 停止移动后开始回中心的等待 ms */
    returnDelay?: number
    /** 光斑回中心的动画时长 ms */
    returnDuration?: number
  }>(),
  { follow: 0.12, size: 280, intensity: 0.32, returnDelay: 700, returnDuration: 900 },
)

const root = ref<HTMLDivElement>()
const spot = ref<HTMLDivElement>()

type Mode = 'idle' | 'follow' | 'return'
let mode: Mode = 'idle'
let raf = 0
let armTimer = 0
let settleTimer = 0
let ro: ResizeObserver | undefined
let mq: MediaQueryList | undefined
let reduced = false
// 光斑相对容器中心的偏移；容器锚点本身就是 50%，resize 时中心自动跟着变
let x = 0
let y = 0
let tx = 0
let ty = 0
// 0～1 的速度拉伸量，也用来把不透明度从常态推到 intensity
let stretch = 0
let lastPx = 0
let lastPy = 0
let lastPt = 0
let lastFrame = 0

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
function baseOpacity() {
  return clamp(props.intensity, 0, 1) * 0.25
}

function applyVars() {
  const el = root.value
  if (!el) return
  const w = el.clientWidth
  const h = el.clientHeight
  // 拉伸最多 1.35 倍，先把直径压到短边的 80%，半径就不会撞出容器
  const d = w && h ? Math.min(props.size, (1.6 * Math.min(w, h)) / 1.35) : 0
  el.style.setProperty('--fx-cg-d', \`\${Math.max(0, d)}px\`)
  el.style.setProperty('--fx-cg-op', baseOpacity().toFixed(3))
}

// 回中心途中的位置由 CSS transition 插值，重新接手前先读回视觉位置，避免跳变
function offsetOf() {
  const el = root.value
  const sp = spot.value
  if (!el || !sp) return { x: 0, y: 0 }
  const r = el.getBoundingClientRect()
  const s = sp.getBoundingClientRect()
  return { x: s.left + s.width / 2 - (r.left + r.width / 2), y: s.top + s.height / 2 - (r.top + r.height / 2) }
}

function stopLoop() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

function paint() {
  const sp = spot.value
  if (!sp) return
  const sx = 1 + 0.35 * stretch
  const sy = 1 - 0.12 * stretch
  sp.style.transform = \`translate(calc(-50% + \${x.toFixed(1)}px), calc(-50% + \${y.toFixed(1)}px)) scale(\${sx.toFixed(3)}, \${sy.toFixed(3)})\`
  const op = baseOpacity() + (clamp(props.intensity, 0, 1) - baseOpacity()) * stretch
  sp.style.opacity = op.toFixed(3)
}

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(50, now - lastFrame) // 后台标签页回来后不跳步
  lastFrame = now
  const f = clamp(props.follow, 0.02, 0.4)
  x += (tx - x) * f
  y += (ty - y) * f
  // 速度低于阈值后约 250ms 收回拉伸和增亮
  stretch = Math.max(0, stretch - dt / 250)
  paint()
}

function beginReturn(dur: number) {
  stopLoop()
  clearTimeout(armTimer)
  const sp = spot.value
  if (!sp) return
  const o = offsetOf()
  x = o.x
  y = o.y
  stretch = 0
  sp.style.transition = \`transform \${dur}ms cubic-bezier(0.22, 1, 0.36, 1), opacity \${dur}ms cubic-bezier(0.22, 1, 0.36, 1)\`
  sp.style.transform = 'translate(-50%, -50%)'
  // 清空行值，落回 CSS 里的常态不透明度
  sp.style.opacity = ''
  mode = 'return'
  clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    mode = 'idle'
    sp.style.transition = 'none'
  }, dur + 30)
}

function onMove(e: PointerEvent) {
  if (reduced) return
  const el = root.value
  const sp = spot.value
  if (!el || !sp) return
  const r = el.getBoundingClientRect()
  // display:none 或宽高为 0 时 rect 全是 0，直接不启动
  if (!r.width || !r.height) return
  tx = e.clientX - r.left - r.width / 2
  ty = e.clientY - r.top - r.height / 2
  const now = performance.now()
  if (lastPt) {
    const speed = Math.hypot(e.clientX - lastPx, e.clientY - lastPy) / Math.max(1, now - lastPt)
    // 约 1.2px/ms 以上视为快速，拉伸到顶
    stretch = Math.max(stretch, Math.min(1, speed / 1.2))
  }
  lastPx = e.clientX
  lastPy = e.clientY
  lastPt = now
  if (mode !== 'follow') {
    clearTimeout(settleTimer)
    if (mode === 'return') {
      const o = offsetOf()
      x = o.x
      y = o.y
    }
    sp.style.transition = 'none'
    mode = 'follow'
    lastFrame = now
    raf = requestAnimationFrame(tick)
  }
  clearTimeout(armTimer)
  armTimer = setTimeout(() => {
    if (mode === 'follow') beginReturn(props.returnDuration)
  }, props.returnDelay)
}

function onLeave() {
  lastPt = 0
  if (mode === 'follow') beginReturn(300)
  else clearTimeout(armTimer)
}

function resetToIdle() {
  stopLoop()
  clearTimeout(armTimer)
  clearTimeout(settleTimer)
  mode = 'idle'
  x = 0
  y = 0
  tx = 0
  ty = 0
  stretch = 0
  const sp = spot.value
  if (sp) {
    sp.style.transition = 'none'
    sp.style.transform = ''
    sp.style.opacity = ''
  }
}

function onMqChange() {
  reduced = mq?.matches ?? false
  if (reduced) resetToIdle()
}

onMounted(() => {
  const el = root.value
  if (!el) return
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMqChange)
  ro = new ResizeObserver(applyVars)
  ro.observe(el)
  applyVars()
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', onLeave)
})

watch(
  () => [props.size, props.intensity],
  () => applyVars(),
)

onBeforeUnmount(() => {
  stopLoop()
  clearTimeout(armTimer)
  clearTimeout(settleTimer)
  ro?.disconnect()
  mq?.removeEventListener('change', onMqChange)
  const el = root.value
  if (el) {
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerleave', onLeave)
  }
})
<\/script>

<template>
  <div ref="root" class="fx-cg">
    <div ref="spot" class="fx-cg__spot" aria-hidden="true"></div>
    <div class="fx-cg__content"><slot /></div>
  </div>
</template>

<style scoped>
.fx-cg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--fx-surface, #fff);
}
.fx-cg__spot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--fx-cg-d, 280px);
  height: var(--fx-cg-d, 280px);
  transform: translate(-50%, -50%);
  background: radial-gradient(circle closest-side, var(--fx-accent, #e5482d) 0%, transparent 72%);
  opacity: var(--fx-cg-op, 0.08);
  will-change: transform, opacity;
}
.fx-cg__content {
  position: relative;
  height: 100%;
}
@media (prefers-reduced-motion: reduce) {
  .fx-cg__spot {
    transition: none;
  }
}
</style>
`;export{e as default};