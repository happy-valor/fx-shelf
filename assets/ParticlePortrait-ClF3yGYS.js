var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 采样网格步长，越小点越多，人像越细 */
    density?: number
    /** 最亮区域粒子的基础半径 */
    pointSize?: number
    /** 指针吹散粒子的影响半径 */
    scatterRadius?: number
    /** 指针移动时吹散力度，越大越容易打散 */
    scatterStrength?: number
    /** 静止呼吸浮动幅度，像素 */
    breath?: number
  }>(),
  { density: 4, pointSize: 1.6, scatterRadius: 48, scatterStrength: 1, breath: 2 },
)
type Pt = {
  hx: number; hy: number; x: number; y: number; vx: number; vy: number
  r: number; bk: number; ph: number; t: number; hist: number[]
}
const root = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
const probeInk = ref<HTMLSpanElement>(), probeAcc = ref<HTMLSpanElement>()
const BUCKETS = 5
let ctx: CanvasRenderingContext2D | null = null
let pts: Pt[] = [], buckets: Pt[][] = [], trail: Pt[] = []
let w = 0, h = 0, frame = 0, lastTick = 0, lastMoveAt = 0
let reduced = false, ink = '', acc = ''
// 指针事件只存原始坐标，推力与弹簧都在 rAF 里合并处理
let pend: { x: number; y: number } | null = null
let px = 0, py = 0, lastPX = 0, lastPY = 0, pSpeed = 0
let ro: ResizeObserver | undefined, mo: MutationObserver | undefined, mq: MediaQueryList | undefined
const G = (v: number) => \`rgb(\${v} \${v} \${v})\`
function ell(o: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) { o.beginPath(); o.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); o.fill() }
// 离屏灰度人像：几何按 320×300 单位布局再拉伸到容器；它只是采样遮罩，灰度不受主题色约束
function drawPortrait(o: CanvasRenderingContext2D, W: number, H: number) {
  o.clearRect(0, 0, W, H)
  o.save(); o.scale(W / 320, H / 300)
  // 蓬松头发：中等偏暗底，外圈发梢 bumps，顶部发梢高光，两侧垂落
  o.fillStyle = G(77); ell(o, 160, 124, 62, 60)
  for (let i = 0; i < 15; i++) {
    const a = Math.PI + ((i + 0.5) / 15) * Math.PI, jr = 7 + ((i * 37) % 5)
    ell(o, 160 + Math.cos(a) * 60, 124 + Math.sin(a) * 58, jr, jr)
  }
  ell(o, 108, 152, 12, 26); ell(o, 212, 152, 12, 26)
  o.fillStyle = G(123)
  for (let i = 0; i < 9; i++) { const a = Math.PI + ((i + 0.6) / 9) * Math.PI; ell(o, 160 + Math.cos(a) * 56, 124 + Math.sin(a) * 54, 2.5, 4.5) }
  // 脖子（左亮右暗）、两侧肩膀、耳朵（左亮右暗）
  const ng = o.createLinearGradient(140, 0, 182, 0)
  ng.addColorStop(0, G(154)); ng.addColorStop(1, G(110))
  o.fillStyle = ng; o.fillRect(143, 190, 36, 58)
  o.fillStyle = G(68)
  o.beginPath(); o.moveTo(52, 300); o.quadraticCurveTo(96, 240, 146, 236)
  o.lineTo(174, 236); o.quadraticCurveTo(224, 240, 268, 300); o.closePath(); o.fill()
  o.fillStyle = G(169); ell(o, 106, 154, 8, 13)
  o.fillStyle = G(124); ell(o, 214, 154, 8, 13)
  // 脸：横向渐变，左脸受光偏亮、右脸偏暗
  const fg = o.createLinearGradient(110, 0, 210, 0)
  fg.addColorStop(0, G(237)); fg.addColorStop(1, G(138))
  o.fillStyle = fg; ell(o, 160, 150, 50, 63)
  o.fillStyle = G(245); ell(o, 134, 160, 12, 16)
  // 刘海：压住发际线，露出额头中部
  o.fillStyle = G(85)
  o.beginPath(); o.moveTo(104, 142); o.quadraticCurveTo(112, 80, 160, 78)
  o.quadraticCurveTo(208, 80, 216, 142); o.quadraticCurveTo(198, 100, 164, 110)
  o.quadraticCurveTo(130, 118, 104, 142); o.closePath(); o.fill()
  // 五官用明显暗部画出，避免亮脸糊成实心块
  o.fillStyle = G(48)
  for (const ex of [130, 164]) { o.beginPath(); o.roundRect(ex, 133, 26, 5, 2.5); o.fill() }
  ell(o, 143, 148, 6.5, 4.5); ell(o, 177, 148, 6.5, 4.5)
  o.fillStyle = G(92)
  o.beginPath(); o.moveTo(158, 140); o.lineTo(153, 166); o.lineTo(165, 168); o.closePath(); o.fill()
  o.fillStyle = G(58); ell(o, 160, 184, 11, 4.5)
  o.restore()
}
function sample(data: Uint8ClampedArray, W: number, H: number, step: number) {
  const raw: { x: number; y: number; b: number }[] = []
  for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) {
    const i = (((y | 0) * W + (x | 0)) << 2)
    if (data[i + 3]! <= 64) continue // 只采 alpha 大于 0.25 的像素
    const b = data[i]! / 255
    // 确定性抖动，点阵不呆板
    const jx = ((((x * 7 + y * 13) % 5) - 2) * step) / 8
    const jy = ((((x * 3 + y * 11) % 5) * step) / 8) - step / 4
    raw.push({ x: x + jx, y: y + jy, b })
    if (b > 0.62) raw.push({ x: x + step / 4 - jx, y: y + step / 4 - jy, b }) // 亮区更密
  }
  return raw
}
function build() {
  if (w <= 0 || h <= 0) return
  const off = document.createElement('canvas')
  off.width = w; off.height = h
  const o = off.getContext('2d')
  if (!o) return
  drawPortrait(o, w, h)
  const data = o.getImageData(0, 0, w, h).data
  // 点数超上限时加大步长重扫，防止每帧画几万个点
  let step = Math.max(2, Math.round(props.density)), raw = sample(data, w, h, step)
  for (let g = 0; g < 3 && raw.length > 12000; g++) raw = sample(data, w, h, ++step)
  // 可读性校正：点不够就增大半径；半径放到会连成实心块时压暗五官重新露出
  const m = raw.length < 6000 ? Math.min(2.4, Math.sqrt(6000 / Math.max(1, raw.length))) : 1
  const gm = m >= 2 ? 1.4 : 1
  pts = raw.map(({ x, y, b }) => {
    const bb = Math.pow(b, gm)
    // 发梢与肩膀边缘相位略晚，蓬松感
    return { hx: x, hy: y, x, y, vx: 0, vy: 0, bk: Math.min(BUCKETS - 1, (bb * BUCKETS) | 0), t: -1e9, hist: [],
      r: Math.max(0.35, props.pointSize * (0.45 + 0.55 * bb) * m), ph: (Math.abs(y - h * 0.45) / (h * 0.45)) * 1.5 }
  })
  buckets = Array.from({ length: BUCKETS }, () => [] as Pt[])
  for (const p of pts) buckets[p.bk]!.push(p)
}
function readColors() {
  if (probeInk.value) ink = getComputedStyle(probeInk.value).color
  if (probeAcc.value) acc = getComputedStyle(probeAcc.value).color
}
function onMove(e: PointerEvent) { pend = { x: e.clientX, y: e.clientY }; ensure() }
// 离开只清零速度记忆、停止推力，弹簧回位与拖尾淡出由循环继续
function onLeave() { lastPX = 0; lastPY = 0; pSpeed = 0 }
function pushForce(now: number) {
  const R = Math.max(4, props.scatterRadius)
  // 指针越快推力越大，吹散才跟得上手势
  const k = Math.max(0, props.scatterStrength) * (1 + Math.min(3, pSpeed / 700)) * (reduced ? 0.3 : 1)
  for (const p of pts) {
    const dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy
    if (d2 > R * R || d2 < 0.01) continue
    const d = Math.sqrt(d2), f = (1 - d / R) ** 2 * k // 随距离平方衰减
    p.vx += (dx / d) * f; p.vy += (dy / d) * f; p.t = now
    // 只留 120ms 内的 5 段历史
    if (!reduced) { p.hist.push(p.x, p.y); if (p.hist.length > 10) p.hist.splice(0, 2) }
  }
}
function stepFrame(now: number) {
  const dt = Math.min(3, (now - lastTick) / 16.7)
  lastTick = now
  if (pend && root.value) {
    const r = root.value.getBoundingClientRect()
    px = pend.x - r.left; py = pend.y - r.top
    if (px >= 0 && py >= 0 && px <= w && py <= h) {
      pSpeed = Math.hypot(px - lastPX, py - lastPY) * 60
      lastPX = px; lastPY = py; pushForce(now); lastMoveAt = now
    }
    pend = null
  }
  const damp = Math.pow(0.82, dt)
  trail = []
  let active = false
  for (const p of pts) {
    const ox = p.x - p.hx, oy = p.y - p.hy
    p.vx = (p.vx - ox * 0.08 * dt) * damp // home 力 0.08、阻尼 0.82，约 700ms 回位
    p.vy = (p.vy - oy * 0.08 * dt) * damp
    p.x += p.vx * dt; p.y += p.vy * dt
    if (Math.abs(ox) + Math.abs(oy) + Math.abs(p.vx) + Math.abs(p.vy) > 0.03) active = true
    if (now - p.t < 120) { trail.push(p); active = true } else if (p.hist.length) p.hist.length = 0
  }
  return active || now - lastMoveAt < 200
}
function render(now: number) {
  if (!ctx || !ink) return
  ctx.clearRect(0, 0, w, h)
  const cyc = (now / 4000) * Math.PI * 2
  const s = reduced ? 1 : 1 + 0.008 * Math.sin(cyc)
  const cx = w / 2, cy = h / 2
  // 按明度分桶画，上万个点每帧只切 5 次透明度
  ctx.fillStyle = ink
  for (let bk = 0; bk < BUCKETS; bk++) {
    const list = buckets[bk]!
    if (!list.length) continue
    ctx.globalAlpha = 0.32 + 0.64 * ((bk + 0.5) / BUCKETS)
    for (const p of list) {
      const y = reduced ? p.y : p.y + props.breath * Math.sin(cyc + p.ph)
      ctx.beginPath(); ctx.arc(cx + (p.x - cx) * s, cy + (y - cy) * s, p.r, 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.fillStyle = acc
  for (const p of trail) {
    const n = p.hist.length / 2, fade = 1 - (now - p.t) / 120
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = 0.45 * fade * ((i + 1) / n)
      ctx.beginPath(); ctx.arc(p.hist[i * 2]!, p.hist[i * 2 + 1]!, Math.max(0.4, p.r * 0.5), 0, Math.PI * 2); ctx.fill()
    }
  } // 拖尾透明度从 0.45 衰减到 0
  ctx.globalAlpha = 1
}
function loop(now: number) {
  const busy = stepFrame(now)
  render(now)
  // 减弱动态时没有常驻呼吸：粒子回位、拖尾散尽后循环自停
  if (reduced && !busy) { frame = 0; return }
  frame = requestAnimationFrame(loop)
}
function ensure() { if (frame) return; lastTick = performance.now(); frame = requestAnimationFrame(loop) }
function resize() {
  const el = root.value, cv = canvas.value
  if (!el || !cv) return
  w = Math.max(1, el.clientWidth); h = Math.max(1, el.clientHeight)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
  ctx = cv.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  build() // 容器变了重画离屏人像并重采样，人像高度始终约占画布 82%
  render(performance.now())
}
function onMQ() {
  reduced = mq?.matches ?? false
  if (reduced) render(performance.now())
  else ensure()
}
onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMQ)
  readColors()
  resize()
  ro = new ResizeObserver(resize)
  ro.observe(root.value!)
  // 主题切换只换粒子与轨迹颜色，不重采样
  mo = new MutationObserver(() => { readColors(); render(performance.now()) })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
  if (!reduced) ensure()
})
// density / pointSize 只影响采样，不重画离屏人像
watch([() => props.density, () => props.pointSize], () => { build(); render(performance.now()) })
onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  ctx = null
  ro?.disconnect(); mo?.disconnect()
  mq?.removeEventListener('change', onMQ)
})
<\/script>

<template>
  <div ref="root" class="fx-pp" role="img" aria-label="粒子人像" @pointermove="onMove" @pointerleave="onLeave">
    <canvas ref="canvas" class="fx-pp__cv" aria-hidden="true"></canvas>
    <!-- 画布读不了 var() 后备色，用探针把主题文字色 / 强调色固化成可 getComputedStyle 的值 -->
    <span ref="probeInk" class="fx-pp__probe" style="color: var(--fx-ink, #16181d)" aria-hidden="true"></span>
    <span ref="probeAcc" class="fx-pp__probe" style="color: var(--fx-accent, #e5482d)" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.fx-pp { position: relative; width: 100%; height: 100%; }
.fx-pp__cv {
  display: block; width: 100%; height: 100%;
  border-radius: 12px; background: var(--fx-surface, #fff);
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.1);
}
.fx-pp__probe { position: absolute; width: 0; height: 0; opacity: 0; pointer-events: none; }
</style>
`;export{e as default};