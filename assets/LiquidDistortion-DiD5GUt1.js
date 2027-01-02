var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 单个波纹刚生成时的影响半径，单位 px，消散前会扩到 1.5 倍 */
    radius?: number
    /** 画面被推开的最大距离，单位 px */
    strength?: number
    /** 保留的拖尾波纹数量，越大拖尾越长 */
    trail?: number
    /** 单个波纹从生成到消散的毫秒数 */
    duration?: number
  }>(),
  { radius: 70, strength: 22, trail: 16, duration: 900 },
)

const CELL = 10 // 位移只在 10px 网格上算，像素之间插值：既连续又省
type Wave = { x: number; y: number; vx: number; vy: number; t0: number }

const root = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
let ctx: CanvasRenderingContext2D | null = null
let src: ImageData | null = null
let out: ImageData | null = null
let waves: Wave[] = []
let w = 0, h = 0, scale = 1, frame = 0
let lastX = 0, lastY = 0, reduced = false
let ro: ResizeObserver | undefined
let mo: MutationObserver | undefined
let mq: MediaQueryList | undefined

// 画一张海报存成原图，之后每帧都从它取样。颜色读计算值，主题切换后重画
function paint() {
  const el = root.value, cv = canvas.value
  if (!el || !cv) return
  w = el.clientWidth
  h = el.clientHeight
  if (!w || !h) return
  // 像素总数封顶，高分屏大图也不卡
  scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(600000 / (w * h)))
  cv.width = Math.round(w * scale)
  cv.height = Math.round(h * scale)
  const c = (ctx = cv.getContext('2d', { willReadFrequently: true }))
  if (!c) return
  const cs = getComputedStyle(el)
  const ink = cs.color, surface = cs.backgroundColor, accent = cs.outlineColor
  const fill = (color: string, alpha: number) => { c.globalAlpha = alpha; c.fillStyle = color }
  c.setTransform(scale, 0, 0, scale, 0, 0)
  fill(surface, 1)
  c.fillRect(0, 0, w, h)
  // 太阳和它的光晕
  for (const [r, a] of [[h * 0.42, 0.1], [h * 0.3, 0.16], [h * 0.18, 0.9]] as const) {
    fill(accent, a)
    c.beginPath()
    c.arc(w * 0.5, h * 0.44, r, 0, Math.PI * 2)
    c.fill()
  }
  // 远近两层山，越近越亮
  const hill = (base: number, amp: number, k: number, shift: number, alpha: number) => {
    fill(surface, 1)
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 4) c.lineTo(x, h * base - Math.sin(x * k + shift) * h * amp - Math.sin(x * k * 2.3 + shift) * h * amp * 0.4)
    c.lineTo(w, h)
    c.closePath()
    c.fill()
    fill(ink, alpha)
    c.fill()
  }
  hill(0.56, 0.09, 0.014, 1, 0.16)
  hill(0.66, 0.06, 0.02, 3.2, 0.28)
  // 水面：横线让波纹一眼看得出
  fill(surface, 1)
  c.fillRect(0, h * 0.72, w, h)
  fill(ink, 0.08)
  c.fillRect(0, h * 0.72, w, h)
  for (let y = h * 0.72; y < h; y += 9) {
    fill(ink, 0.3)
    c.fillRect(0, y, w, 1)
    fill(accent, 0.55)
    c.fillRect(w * 0.5 - h * 0.15, y + 3, h * 0.3, 2)
  }
  c.globalAlpha = 1
  src = c.getImageData(0, 0, cv.width, cv.height)
  out = c.createImageData(cv.width, cv.height)
}

function tick() {
  frame = 0
  const now = performance.now()
  waves = waves.filter((v) => now - v.t0 < props.duration)
  if (!ctx || !src || !out) return
  if (!waves.length) return ctx.putImageData(src, 0, 0)
  const cols = Math.ceil(w / CELL) + 1, rows = Math.ceil(h / CELL) + 1
  const dx = new Float32Array(cols * rows), dy = new Float32Array(cols * rows), lit = new Float32Array(cols * rows)
  for (const v of waves) {
    const p = (now - v.t0) / props.duration
    const r = props.radius * (0.75 + p * 0.75)
    const amp = props.strength * (1 - p) ** 2
    for (let j = 0, n = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++, n++) {
        const ox = i * CELL - v.x, oy = j * CELL - v.y, d = Math.hypot(ox, oy)
        if (d > r * 2.2) continue
        const env = amp * Math.exp(-((d / r) ** 2))
        // 沿手指方向推开，再叠一圈往外走的涟漪
        const ring = (Math.sin(d * 0.13 - p * 14) * env * 0.4) / (d + 1)
        dx[n] += v.vx * env * 0.5 + ox * ring
        dy[n] += v.vy * env * 0.5 + oy * ring
      }
    }
  }
  // 多个波纹叠加后仍不超过 strength；坡度当成反光的明暗
  for (let n = 0; n < dx.length; n++) {
    const k = Math.hypot(dx[n], dy[n]) / props.strength
    if (k > 1) { dx[n] /= k; dy[n] /= k }
  }
  for (let n = cols + 1; n < lit.length - cols - 1; n++) lit[n] = Math.max(-12, Math.min(44, (dx[n - 1] - dx[n + 1] + dy[n - cols] - dy[n + cols]) * 2.6))
  const W = src.width, H = src.height, a = src.data, b = out.data, cell = CELL * scale
  for (let y = 0, o = 0; y < H; y++) {
    const gy = y / cell, j = Math.floor(gy), fy = gy - j
    for (let x = 0; x < W; x++, o += 4) {
      const gx = x / cell, i = Math.floor(gx), fx = gx - i, n = j * cols + i
      const A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, D = fx * fy, m = n + cols
      const sx = Math.round(x - (dx[n] * A + dx[n + 1] * B + dx[m] * C + dx[m + 1] * D) * scale)
      const sy = Math.round(y - (dy[n] * A + dy[n + 1] * B + dy[m] * C + dy[m + 1] * D) * scale)
      const s = ((sy < 0 ? 0 : sy >= H ? H - 1 : sy) * W + (sx < 0 ? 0 : sx >= W ? W - 1 : sx)) * 4
      const l = lit[n] * A + lit[n + 1] * B + lit[m] * C + lit[m + 1] * D
      b[o] = a[s] + l
      b[o + 1] = a[s + 1] + l
      b[o + 2] = a[s + 2] + l
      b[o + 3] = 255
    }
  }
  ctx.putImageData(out, 0, 0)
  frame = requestAnimationFrame(tick)
}

function at(e: PointerEvent) {
  const r = root.value!.getBoundingClientRect()
  return [e.clientX - r.left, e.clientY - r.top] as const
}

function onEnter(e: PointerEvent) {
  ;[lastX, lastY] = at(e)
}

function onMove(e: PointerEvent) {
  if (reduced) return
  const [x, y] = at(e)
  const mx = x - lastX, my = y - lastY, dist = Math.hypot(mx, my)
  if (dist < 6) return // 走够 6px 才记一个，慢慢挪也不会堆满
  const speed = Math.min(dist / 30, 1) * 0.6 + 0.4 // 越快推得越开
  waves.push({ x, y, vx: (mx / dist) * speed, vy: (my / dist) * speed, t0: performance.now() })
  if (waves.length > props.trail) waves.shift()
  lastX = x
  lastY = y
  if (!frame) frame = requestAnimationFrame(tick)
}

const onMq = (e: MediaQueryListEvent) => { reduced = e.matches }

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMq)
  paint()
  ro = new ResizeObserver(() => {
    if (root.value && (root.value.clientWidth !== w || root.value.clientHeight !== h)) paint()
  })
  ro.observe(root.value!)
  mo = new MutationObserver(paint)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  ro?.disconnect()
  mo?.disconnect()
  mq?.removeEventListener('change', onMq)
})
<\/script>

<template>
  <div ref="root" class="fx-liquid" role="img" aria-label="日落海面" @pointerenter="onEnter" @pointerdown="onEnter" @pointermove="onMove">
    <canvas ref="canvas" class="fx-liquid__canvas" aria-hidden="true"></canvas>
  </div>
</template>

<style scoped>
.fx-liquid {
  position: relative;
  width: 100%;
  height: 240px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  /* 画布里用不了 var()，这三个属性只用来把变量变成读得到的颜色；轮廓宽 0，不显示 */
  color: var(--fx-ink, #16181d);
  background: var(--fx-surface, #fff);
  outline: 0 solid var(--fx-accent, #e5482d);
  touch-action: pan-y;
}
.fx-liquid__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
`;export{e as default};