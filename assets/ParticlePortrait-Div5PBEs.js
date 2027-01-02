var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 粒子数量，越大人像越细密；超过 20000 按上限生成 */
    particleCount?: number
    /** 指针影响半径，单位 CSS px */
    scatterRadius?: number
    /** 吹散力度，0 关闭交互，1 为默认 */
    scatterStrength?: number
    /** 呼吸浮动幅度，单位 CSS px，0 关闭 */
    breathAmount?: number
    /** 拖尾保留帧数，0 关闭拖尾 */
    trailLength?: number
  }>(),
  { particleCount: 12000, scatterRadius: 90, scatterStrength: 1, breathAmount: 2, trailLength: 4 },
)

const root = ref<HTMLElement>(), probe = ref<HTMLElement>()
const view = ref<HTMLCanvasElement>(), trailEl = ref<HTMLCanvasElement>()

// 蒙版用固定低分辨率：重采样后足够柔和，主题切换和缩放都不用重建它
const MAP_W = 80, MAP_H = 100
let luma = new Float32Array(MAP_W * MAP_H), maxV = 1
let ctx: CanvasRenderingContext2D | null = null, tctx: CanvasRenderingContext2D | null = null
let w = 0, h = 0, raf = 0, tick = 0
let ro: ResizeObserver | null = null, mq: MediaQueryList | null = null
let reduced = false, trailDirty = false
// 指针状态：move 只记原始坐标，位移和速度在 rAF 里合并，高频事件不逐次进物理
let pendX = 0, pendY = 0, ptrX = 0, ptrY = 0, pvx = 0, pvy = 0, ptrMoved = false, ptrIn = false
// 粒子拆成并行的 TypedArray，两三万粒子每帧一次循环才扛得住
let hx = new Float32Array(0), hy = new Float32Array(0), px = new Float32Array(0), py = new Float32Array(0)
let vx = new Float32Array(0), vy = new Float32Array(0), ph = new Float32Array(0), sz = new Float32Array(0)
let byBucket: number[][] = [], palette: string[] = [], accentCache = ''

// 画布吃不了 CSS 变量：借一个隐藏元素把主题变量解析成具体 rgb 再缓存
// （probe 只在挂载后使用，取色时必然存在）
function readProbe(hueOff: number, inkPct: number): string {
  const el = probe.value!
  el.style.setProperty('--fx-pp-h', \`\${hueOff}deg\`)
  el.style.color = 'oklch(from var(--fx-accent, #e5482d) l c calc(h + var(--fx-pp-h)))'
  const c = getComputedStyle(el).color
  if (inkPct <= 0) return c
  el.style.color = \`color-mix(in oklab, \${c} \${100 - inkPct}%, var(--fx-ink, #16181d))\`
  return getComputedStyle(el).color || c
}

function stamp(cx: number, cy: number, rx: number, ry: number, v: number) {
  for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(MAP_H - 1, Math.ceil(cy + ry)); y++)
    for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(MAP_W - 1, Math.ceil(cx + rx)); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
      if (d <= 1) luma[y * MAP_W + x] = Math.max(luma[y * MAP_W + x], v * (1 - d * d * 0.5))
    }
}

function buildMask() {
  luma = new Float32Array(MAP_W * MAP_H)
  // 头部椭圆打底，发际、鬓角、双眼、鼻、嘴、颈叠出一张能认的脸
  stamp(40, 46, 20, 27, 1), stamp(40, 27, 19, 10, 1.15)
  stamp(22, 38, 2.5, 12, 0.9), stamp(58, 38, 2.5, 12, 0.9)
  stamp(32, 44, 3.2, 2.2, 1.2), stamp(48, 44, 3.2, 2.2, 1.2)
  stamp(40, 52, 1.4, 5, 0.85), stamp(40, 63, 8, 1.8, 1.05)
  stamp(40, 80, 7, 11, 0.8)
  maxV = luma.reduce((a, b) => (b > a ? b : a), 1)
}

// 8 个色桶：色相从强调色按亮度 ±25° 偏移，明度向文字色插值，不引入额外色相
function buildPalette() {
  palette = []
  for (let b = 0; b < 8; b++) palette.push(readProbe((b / 7 - 0.5) * 50, 80 - b * 10))
  accentCache = readProbe(0, 0)}

function sample() {
  const target = Math.min(props.particleCount, 20000)
  let sum = 0
  for (let i = 0; i < luma.length; i++) sum += luma[i]
  if (!sum || w < 10 || h < 10) return
  // 步长由每颗粒子摊到的蒙版面积推出；粒子太少时抬高步长，避免轮廓断裂
  let step = Math.sqrt(sum / target)
  if (target < 1200) step = Math.max(step, 1.8)
  const k = Math.min(w / MAP_W, h / MAP_H) * 0.82
  const ox = px, oy = py, oldN = ox.length
  const xs: number[] = [], ys: number[] = [], bs: number[] = [], ss: number[] = [], ps: number[] = []
  for (let fy = 0; fy < MAP_H; fy += step) {
    const my = Math.min(MAP_H - 1, Math.round(fy))
    for (let fx = 0; fx < MAP_W; fx += step) {
      const mx = Math.min(MAP_W - 1, Math.round(fx))
      const v = luma[my * MAP_W + mx]
      if (v <= 0) continue
      // 每点期望粒子数 = v*target*step²/sum：取整加概率凑整，总量贴近 target
      const e = (v * target * step * step) / sum
      let cnt = Math.floor(e)
      if (Math.random() < e - cnt) cnt++
      if (target < 1200) cnt = Math.max(1, Math.round(e))
      const b = Math.round((v / maxV) * 7)
      for (let i = 0; i < cnt; i++) {
        const jx = (Math.random() - 0.5) * Math.min(step, 1), jy = (Math.random() - 0.5) * Math.min(step, 1)
        xs.push(w / 2 + (mx + jx - MAP_W / 2) * k)
        ys.push(h / 2 + (my + jy - MAP_H / 2) * k)
        bs.push(b)
        ss.push(1 + b / 7)
        ps.push((xs.length * 0.6180339887 % 1) * Math.PI * 2 + ys.length * 0.05)
      }
    }
  }
  const n = xs.length
  hx = Float32Array.from(xs); hy = Float32Array.from(ys)
  px = new Float32Array(n); py = new Float32Array(n)
  vx = new Float32Array(n); vy = new Float32Array(n)
  ph = Float32Array.from(ps); sz = Float32Array.from(ss)
  // 尺寸变化只挪 home：旧位置原地保留，靠弹簧滑到新家，不重新生成
  for (let i = 0; i < n; i++) {
    px[i] = i < oldN ? ox[i] : hx[i]
    py[i] = i < oldN ? oy[i] : hy[i]
  }
  byBucket = Array.from({ length: 8 }, () => [])
  for (let i = 0; i < n; i++) byBucket[bs[i]!].push(i)
  if (!palette.length) buildPalette()
}

function onMove(e: PointerEvent) {
  pendX = e.clientX; pendY = e.clientY; ptrMoved = true; ptrIn = true
}
function onLeave() {
  // 快速移出也立刻收手：清掉速度，力条件不再成立，粒子直接按弹簧回位
  ptrIn = false; ptrMoved = false; pvx = 0; pvy = 0
}

function frame(t: number) {
  raf = requestAnimationFrame(frame)
  if (!ctx || !root.value) return
  if (ptrIn) {
    const r = root.value.getBoundingClientRect()
    if (ptrMoved) {
      const nx = pendX - r.left, ny = pendY - r.top
      pvx = nx - ptrX; pvy = ny - ptrY
      ptrX = nx; ptrY = ny; ptrMoved = false
    } else {
      pvx *= 0.5; pvy *= 0.5 // 指针停下：速度衰减完就断力，只剩回位
    }
  }
  const scattering = ptrIn && props.scatterStrength > 0 && Math.abs(pvx) + Math.abs(pvy) > 0.3
  const breath = reduced ? 0 : props.breathAmount
  const kSpring = reduced ? 0.16 : 0.08, damp = reduced ? 0.72 : 0.82
  const str = props.scatterStrength * (reduced ? 0.5 : 1), R = props.scatterRadius
  for (let i = 0; i < px.length; i++) {
    const hbx = hx[i] + (breath ? Math.sin(t / 5000 + ph[i]) * breath : 0)
    const hby = hy[i] + (breath ? Math.cos(t / 6200 + ph[i] * 1.3) * breath : 0)
    let ax = (hbx - px[i]) * kSpring, ay = (hby - py[i]) * kSpring
    if (scattering) {
      const dx = px[i] - ptrX, dy = py[i] - ptrY, d = Math.hypot(dx, dy)
      if (d < R && d > 0.01) {
        // 远离指针的斥力 + 沿指针速度方向的推力，随距离线性衰减
        const f = (1 - d / R) * str
        ax += (dx / d) * f * 3.4 + pvx * f * 0.05
        ay += (dy / d) * f * 3.4 + pvy * f * 0.05
      }
    }
    vx[i] = (vx[i] + ax) * damp; vy[i] = (vy[i] + ay) * damp
    px[i] += vx[i]; py[i] += vy[i]
  }
  const trailOn = props.trailLength > 0 && !reduced && scattering
  if (tctx) {
    if (trailOn) {
      tctx.fillStyle = palette[4]!; tctx.globalAlpha = 0.45
      for (let i = 0; i < px.length; i++) {
        if (Math.abs(vx[i]) + Math.abs(vy[i]) >= 0.8) tctx.fillRect(px[i] - 0.5, py[i] - 0.5, 1.5, 1.5)
      }
      tctx.globalAlpha = 1
      // trailLength 当半衰帧数：保留越久，每帧 destination-out 抹掉的越少
      tctx.globalCompositeOperation = 'destination-out'
      tctx.fillStyle = \`rgb(0 0 0 / \${1 - Math.pow(0.5, 1 / props.trailLength)})\`
      tctx.fillRect(0, 0, w, h)
      tctx.globalCompositeOperation = 'source-over'
      trailDirty = true
    } else if (trailDirty) {
      tctx.clearRect(0, 0, w, h)
      trailDirty = false
    }
  }
  ctx.clearRect(0, 0, w, h)
  for (let b = 0; b < 8; b++) {
    ctx.fillStyle = palette[b]!
    for (const i of byBucket[b]!) {
      const s = sz[i]
      ctx.fillRect(px[i] - s / 2, py[i] - s / 2, s, s)
    }
  }
  // 主题变量没有 change 事件：隔一段帧重读强调色，变了只换色桶，不动位置
  if (++tick % 45 === 0 && readProbe(0, 0) !== accentCache) buildPalette()
}

function resize() {
  const el = root.value
  if (!el) return
  const cw = el.clientWidth, ch = el.clientHeight
  if (cw < 10 || ch < 10 || (cw === w && ch === h)) return
  w = cw; h = ch
  const dpr = window.devicePixelRatio || 1
  for (const c of [view.value, trailEl.value]) {
    if (!c) continue
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
  }
  // 物理和半径全按 CSS px 算，设备像素缩放只放在 transform 里
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  tctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  sample()
}

function onMq() {
  reduced = mq?.matches ?? false
  if (reduced && tctx) { tctx.clearRect(0, 0, w, h); trailDirty = false }
}

// 数量变了只重采样：换一套 home，旧位置原地保留，靠弹簧过渡过去
watch(() => props.particleCount, () => sample())

onMounted(() => {
  ctx = view.value?.getContext('2d') ?? null
  tctx = trailEl.value?.getContext('2d') ?? null
  buildMask()
  buildPalette()
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMq)
  resize()
  ro = new ResizeObserver(resize)
  ro.observe(root.value!)
  raf = requestAnimationFrame(frame)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  mq?.removeEventListener('change', onMq)
  ctx = null
  tctx = null
})
<\/script>

<template>
  <div ref="root" class="fx-pp" role="img" aria-label="由粒子汇聚而成的人像，移动指针可将其打散"
    @pointermove="onMove" @pointerleave="onLeave">
    <canvas ref="trailEl" class="fx-pp__trail" aria-hidden="true" />
    <canvas ref="view" class="fx-pp__view" aria-hidden="true" />
    <span ref="probe" class="fx-pp__probe" aria-hidden="true" />
  </div>
</template>

<style scoped>
.fx-pp { position: relative; width: 100%; height: 100%; max-width: 100%; overflow: hidden; touch-action: pan-y; }
.fx-pp__view, .fx-pp__trail { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
.fx-pp__trail { pointer-events: none; }
.fx-pp__probe { position: absolute; width: 0; height: 0; opacity: 0; pointer-events: none; }
</style>
`;export{e as default};