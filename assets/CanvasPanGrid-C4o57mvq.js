var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 网格间距，单位 px，最小 8 */
    gridSize?: number
    /** 惯性衰减系数，范围 0.80 到 0.98，越大滑得越远 */
    damping?: number
    /** 边界橡皮筋阻尼和松手回弹 */
    bounce?: boolean
    /** 最大平移距离占容器宽高的比例，范围 0 到 1 */
    maxPanRatio?: number
  }>(),
  { gridSize: 24, damping: 0.92, bounce: true, maxPanRatio: 0.5 },
)

const root = ref<HTMLDivElement>()

let ox = 0, oy = 0, raf = 0, moveFrame = 0, dragging = false
let startX = 0, startY = 0, baseX = 0, baseY = 0
let samples: { t: number; x: number; y: number }[] = []
let pending: PointerEvent | null = null

const noMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const step = () => Math.max(props.gridSize, 8)

/** 容器越小允许平移的距离越小，但保底一个网格间距，否则根本拖不动 */
function bounds() {
  const el = root.value
  if (!el) return { bx: step(), by: step() }
  const r = Math.min(Math.max(props.maxPanRatio, 0), 1)
  return { bx: Math.max(step(), el.clientWidth * r), by: Math.max(step(), el.clientHeight * r) }
}

function setPan(rawX: number, rawY: number) {
  const { bx, by } = bounds()
  const soft = (v: number, b: number) => (props.bounce ? b + (v - b) * 0.35 : b)
  ox = rawX > bx ? soft(rawX, bx) : rawX < -bx ? soft(rawX, -bx) : rawX
  oy = rawY > by ? soft(rawY, by) : rawY < -by ? soft(rawY, -by) : rawY
  apply()
}

function apply() {
  const el = root.value
  if (!el) return
  el.style.setProperty('--ox', \`\${ox}px\`)
  el.style.setProperty('--oy', \`\${oy}px\`)
  el.style.setProperty('--edge', \`\${(edgeAlpha(ox, bounds().bx) * 100).toFixed(1)}%\`)
}

/** 越接近边界阴影越深，越界后钉在约 22% */
function edgeAlpha(v: number, b: number) {
  const a = Math.abs(v)
  return a >= b ? 0.22 : Math.max(0, a / b - 0.4) * 0.2
}

function onDown(e: PointerEvent) {
  cancelAnimationFrame(raf)
  raf = 0
  dragging = true
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  startX = e.clientX
  startY = e.clientY
  baseX = ox
  baseY = oy
  samples = [{ t: performance.now(), x: e.clientX, y: e.clientY }]
  root.value?.classList.add('fx-pan--grabbing')
}

function onMove(e: PointerEvent) {
  if (!dragging) return
  // 指针事件比帧快，先存下最新一次，每帧只画一遍
  pending = e
  if (moveFrame) return
  moveFrame = requestAnimationFrame(() => {
    moveFrame = 0
    const ev = pending
    if (!ev || !dragging) return
    const t = performance.now()
    samples.push({ t, x: ev.clientX, y: ev.clientY })
    while (samples.length > 2 && t - samples[0].t > 260) samples.shift()
    setPan(baseX + ev.clientX - startX, baseY + ev.clientY - startY)
  })
}

/** 取最后 120ms 的平均速度，换算成 px/帧（60fps），矢量长度封顶 40 */
function velocity() {
  const t = performance.now()
  const recent = samples.filter((s) => t - s.t <= 120)
  if (recent.length < 2) return { vx: 0, vy: 0 }
  const a = recent[0]!
  const b = recent[recent.length - 1]!
  const ms = Math.max(b.t - a.t, 16)
  let vx = ((b.x - a.x) / ms) * 16.67
  let vy = ((b.y - a.y) / ms) * 16.67
  const len = Math.hypot(vx, vy)
  if (len > 40) [vx, vy] = [(vx / len) * 40, (vy / len) * 40]
  return { vx, vy }
}

function onUp() {
  if (!dragging) return
  dragging = false
  root.value?.classList.remove('fx-pan--grabbing')
  if (noMotion()) return
  const { vx, vy } = velocity()
  if (Math.hypot(vx, vy) > 1) glide(vx, vy)
  else rebound()
}

function glide(vx: number, vy: number) {
  const d = Math.min(0.98, Math.max(0.8, props.damping))
  raf = requestAnimationFrame(() => {
    vx *= d
    vy *= d
    ox += vx
    oy += vy
    if (!props.bounce) {
      const { bx, by } = bounds()
      ox = Math.min(bx, Math.max(-bx, ox))
      oy = Math.min(by, Math.max(-by, oy))
    }
    apply()
    if (Math.hypot(vx, vy) < 0.2) rebound()
    else glide(vx, vy)
  })
}

/** 420ms cubic-bezier(0.22,1,0.36,1) 的手感，接近 easeOutQuart */
function rebound() {
  const { bx, by } = bounds()
  const tx = Math.min(bx, Math.max(-bx, ox))
  const ty = Math.min(by, Math.max(-by, oy))
  if (tx === ox && ty === oy) return
  const fx = ox, fy = oy
  const t0 = performance.now()
  raf = requestAnimationFrame(() => {
    const p = Math.min(1, (performance.now() - t0) / 420)
    const e = 1 - Math.pow(1 - p, 4)
    ox = fx + (tx - fx) * e
    oy = fy + (ty - fy) * e
    apply()
    if (p < 1) rebound()
  })
}

/** 键盘等价路径：方向键按一个网格间距平移 */
function onKey(e: KeyboardEvent) {
  const dirs: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const d = dirs[e.key]
  if (!d) return
  e.preventDefault()
  cancelAnimationFrame(raf)
  raf = 0
  setPan(ox + d[0] * step(), oy + d[1] * step())
}

onMounted(() => {
  const el = root.value
  if (!el) return
  // 起始让一根网格线穿过中心，跟准星对齐
  ox = (el.clientWidth / 2) % step()
  oy = (el.clientHeight / 2) % step()
  apply()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  cancelAnimationFrame(moveFrame)
  dragging = false
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-pan"
    tabindex="0"
    role="application"
    aria-label="可平移的网格画布，方向键移动"
    :style="{ '--gs': \`\${step()}px\` }"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @keydown="onKey"
  >
    <span class="fx-pan__cross" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.fx-pan {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background-color: var(--fx-surface, #fff);
  background-image:
    linear-gradient(to right, var(--fx-line, #d9dce1) 1px, transparent 1px),
    linear-gradient(to bottom, var(--fx-line, #d9dce1) 1px, transparent 1px);
  background-size: var(--gs) var(--gs);
  background-position: var(--ox, 0px) var(--oy, 0px);
  touch-action: none;
  user-select: none;
  cursor: grab;
  outline: none;
}
.fx-pan--grabbing {
  cursor: grabbing;
}
/* 边界阴影：用文字色调深，--edge 由脚本按接近边界的程度给出 */
.fx-pan::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 28px color-mix(in srgb, var(--fx-ink, #16181d) var(--edge, 0%), transparent);
}
.fx-pan__cross {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 30px;
  height: 30px;
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.fx-pan__cross::before,
.fx-pan__cross::after {
  content: '';
  position: absolute;
  background: var(--fx-accent, #e5482d);
}
.fx-pan__cross::before {
  left: 0;
  top: 14px;
  width: 30px;
  height: 2px;
}
.fx-pan__cross::after {
  left: 14px;
  top: 0;
  width: 2px;
  height: 30px;
}
.fx-pan:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-pan::before {
    box-shadow: none;
  }
}
</style>
`;export{e as default};