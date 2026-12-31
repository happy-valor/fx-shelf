var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 点阵间距，单位 px，越小越密 */
    spacing?: number
    /** 基础圆点直径，单位 px */
    dotSize?: number
    /** 指针影响半径，单位 px */
    influenceRadius?: number
    /** 指针中心处圆点最大放大倍率 */
    maxScale?: number
    /** 停止移动后恢复原状时长，单位 ms */
    returnDuration?: number
  }>(),
  { spacing: 20, dotSize: 3, influenceRadius: 140, maxScale: 2.4, returnDuration: 260 },
)

// 点数上限：spacing 调得过小时按面积反推自动加大间距，防止每帧画几万个圆
const MAX_POINTS = 1400
// 指针最后一次移动超过这个毫秒数视为停下，进入恢复阶段
const IDLE_MS = 120
const BASE_ALPHA = 0.16, PEAK_ALPHA = 0.42

// 颜色探针：CSS 里写 var(--fx-ink, #16181d)，读回来已是当前主题的实际颜色
const root = ref<HTMLSpanElement>(), canvas = ref<HTMLCanvasElement>(), probe = ref<HTMLSpanElement>()

type Dot = { x: number; y: number; r: number; ox: number; oy: number; a: number }

let ctx2d: CanvasRenderingContext2D | null = null
let dots: Dot[] = []
// 恢复阶段的起点快照：要在 returnDuration 内从当前状态插回基础值
let snapshot: Dot[] = []
let cssW = 0, cssH = 0, effS = 20, inkColor = ''
let px = 0, py = 0
let mode: 'idle' | 'follow' | 'return' = 'idle'
let lastTick = 0, lastMoveAt = 0, returnAt = 0
let raf = 0, reduced = false
let container: HTMLElement | null = null
let ro: ResizeObserver | undefined, mo: MutationObserver | undefined, mq: MediaQueryList | undefined

const baseRadius = () => Math.max(0.5, props.dotSize) / 2

function layout() {
  const el = root.value, cv = canvas.value
  if (!el || !cv) return
  cssW = el.clientWidth
  cssH = el.clientHeight
  if (cssW <= 0 || cssH <= 0) return
  const dpr = window.devicePixelRatio || 1
  // 按设备像素放大画布再缩回 CSS 坐标，高 DPI 下点边缘才不发虚
  cv.width = Math.round(cssW * dpr)
  cv.height = Math.round(cssH * dpr)
  ctx2d?.setTransform(dpr, 0, 0, dpr, 0, 0)
  let s = Math.max(4, props.spacing)
  if (Math.ceil(cssW / s) * Math.ceil(cssH / s) > MAX_POINTS) s = Math.sqrt((cssW * cssH) / MAX_POINTS)
  effS = s
  const cols = Math.max(1, Math.round(cssW / s))
  const rows = Math.max(1, Math.round(cssH / s))
  // 点阵居中铺满，resize / spacing 变化后整阵重算，不会错位
  const gx = (cssW - (cols - 1) * s) / 2, gy = (cssH - (rows - 1) * s) / 2
  const r0 = baseRadius()
  dots = []
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) dots.push({ x: gx + i * s, y: gy + j * s, r: r0, ox: 0, oy: 0, a: BASE_ALPHA })
}

function readColors() {
  const el = probe.value
  if (el) inkColor = getComputedStyle(el).color
}

function draw() {
  if (!ctx2d || !inkColor || cssW <= 0) return
  ctx2d.clearRect(0, 0, cssW, cssH)
  ctx2d.fillStyle = inkColor
  for (const d of dots) {
    ctx2d.globalAlpha = d.a
    ctx2d.beginPath()
    ctx2d.arc(d.x + d.ox, d.y + d.oy, d.r, 0, Math.PI * 2)
    ctx2d.fill()
  }
  ctx2d.globalAlpha = 1
}

const redraw = () => {
  layout()
  draw()
}

// cubic-bezier(0.22, 0.61, 0.36, 1)：二分反解参数 t，每帧解一次而不是逐点解
function ease(p: number) {
  let lo = 0, hi = 1
  for (let i = 0; i < 14; i++) {
    const t = (lo + hi) / 2, u = 1 - t
    if (3 * u * u * t * 0.22 + 3 * u * t * t * 0.36 + t ** 3 < p) lo = t
    else hi = t
  }
  const t = (lo + hi) / 2, u = 1 - t
  return 3 * u * u * t * 0.61 + 3 * u * t * t + t ** 3
}

function followStep(dt: number) {
  const R = Math.max(1, props.influenceRadius)
  const r0 = baseRadius()
  const scale = Math.max(1, props.maxScale)
  // 指数逼近：连续移动时网点像被指针推开，而不是瞬移到目标位
  const k = 1 - Math.exp(-dt / 90)
  for (const d of dots) {
    let tr = r0, tox = 0, toy = 0, ta = BASE_ALPHA
    const dx = d.x - px, dy = d.y - py
    const dist = Math.hypot(dx, dy)
    if (dist < R) {
      const t = 1 - dist / R
      const inf = t * t * (3 - 2 * t)
      tr = r0 * (1 + (scale - 1) * inf)
      const inv = dist > 0.001 ? (effS * 0.14 * inf) / dist : 0
      tox = dx * inv, toy = dy * inv
      ta = BASE_ALPHA + (PEAK_ALPHA - BASE_ALPHA) * inf
    }
    d.r += (tr - d.r) * k
    d.ox += (tox - d.ox) * k
    d.oy += (toy - d.oy) * k
    d.a += (ta - d.a) * k
  }
}

function ensureLoop() {
  if (raf || reduced) return
  lastTick = performance.now()
  raf = requestAnimationFrame(tick)
}

function stopLoop() {
  cancelAnimationFrame(raf)
  raf = 0
}

function beginReturn() {
  snapshot = dots.map((d) => ({ ...d }))
  returnAt = performance.now()
  mode = 'return'
  ensureLoop()
}

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(50, now - lastTick)
  lastTick = now
  // 停下 IDLE_MS 后转入恢复阶段；恢复完成后循环自停，静止时不空转
  if (mode === 'follow') {
    if (now - lastMoveAt >= IDLE_MS) beginReturn()
    else followStep(dt)
  }
  if (mode === 'return') {
    const e = ease(Math.min(1, (now - returnAt) / Math.max(1, props.returnDuration)))
    const r0 = baseRadius()
    for (let i = 0; i < dots.length; i++) {
      // ?? d：点阵中途被 resize / spacing 重排时快照对不上号，直接当已在基础值
      const d = dots[i]!, f = snapshot[i] ?? d
      d.r = f.r + (r0 - f.r) * e
      d.ox = f.ox * (1 - e)
      d.oy = f.oy * (1 - e)
      d.a = f.a + (BASE_ALPHA - f.a) * e
    }
    if (e >= 1) {
      mode = 'idle'
      draw()
      stopLoop()
      return
    }
  }
  draw()
}

function onMove(e: PointerEvent) {
  // 事件只记坐标，重算和绘制都合并进 rAF，指针高频移动也不会每事件重画
  if (reduced || !container) return
  const rect = container.getBoundingClientRect()
  px = e.clientX - rect.left
  py = e.clientY - rect.top
  lastMoveAt = performance.now()
  mode = 'follow'
  ensureLoop()
}

// 触屏没有 pointerleave，抬手即视为离开
function onOut(e: PointerEvent) {
  if (mode === 'follow' && (e.type === 'pointerleave' || e.pointerType === 'touch')) beginReturn()
}

function onMQ() { reduced = mq?.matches ?? false; if (reduced) { stopLoop(); draw() } }

onMounted(() => {
  const el = root.value
  container = el?.parentElement ?? null
  if (!el || !container) return
  ctx2d = canvas.value!.getContext('2d')
  readColors()
  redraw()
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMQ)
  // 根元素 pointer-events: none，监听挂在所在容器上，不挡前景交互
  container.addEventListener('pointermove', onMove)
  container.addEventListener('pointerleave', onOut)
  container.addEventListener('pointerup', onOut)
  container.addEventListener('pointercancel', onOut)
  ro = new ResizeObserver(redraw)
  ro.observe(el)
  // 主题切换只改根元素属性，观察到就重读文字色立即重绘
  mo = new MutationObserver(() => { readColors(); draw() })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
})

watch([() => props.spacing, () => props.dotSize], redraw)

onBeforeUnmount(() => {
  stopLoop()
  ro?.disconnect()
  mo?.disconnect()
  mq?.removeEventListener('change', onMQ)
  container?.removeEventListener('pointermove', onMove)
  container?.removeEventListener('pointerleave', onOut)
  container?.removeEventListener('pointerup', onOut)
  container?.removeEventListener('pointercancel', onOut)
  container = null
})
<\/script>

<template>
  <span ref="root" class="fx-ht" aria-hidden="true">
    <canvas ref="canvas" class="fx-ht__canvas"></canvas>
    <span ref="probe" class="fx-ht__probe"></span>
  </span>
</template>

<style scoped>
.fx-ht {
  position: absolute;
  inset: 0;
  /* 只是背景点阵，不吃事件也不影响内容排布 */
  pointer-events: none;
  overflow: hidden;
}
.fx-ht__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
.fx-ht__probe {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};