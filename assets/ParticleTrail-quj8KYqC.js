var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 0 到 1，控制默认稀疏粒子和拖尾粒子的生成概率；0 表示几乎不出现粒子 */
    density?: number
    /** 粒子向下加速度，单位 px/s²；越大下落越急 */
    gravity?: number
    /** 拖尾粒子从生成到完全淡出的时长，单位 ms */
    lifetime?: number
    /** 同时保留的最大粒子数，用于限制快速移动时的性能开销 */
    maxParticles?: number
  }>(),
  { density: 0.45, gravity: 420, lifetime: 900, maxParticles: 80 },
)

type Particle = { x: number; y: number; vx: number; vy: number; born: number; trail: boolean }

const root = ref<HTMLDivElement>(), canvas = ref<HTMLCanvasElement>()
let ctx: CanvasRenderingContext2D | null = null
let ro: ResizeObserver | undefined
let mo: MutationObserver | undefined
let io: IntersectionObserver | undefined
let frame = 0, w = 0, h = 0
let reduced = false, visible = true
let particles: Particle[] = []
let accent = '', soft = ''

// 指针事件只记录原始坐标，生成与积分都在下一帧做，高频事件用 rAF 合并
let pending: { x: number; y: number } | null = null
let lastPt: { x: number; y: number } | null = null
let pvx = 0, pvy = 0
let distAcc = 0
let nextAmbientAt = 0

// 画布用不了 var() 后备，先把颜色固化成能被 getComputedStyle 读到的自定义属性
function readColors() {
  if (!root.value) return
  const cs = getComputedStyle(root.value)
  accent = cs.getPropertyValue('--fx-pt-accent')
  soft = cs.getPropertyValue('--fx-pt-soft')
}

function bez1(a1: number, a2: number, s: number) {
  const u = 1 - s
  return 3 * u * u * s * a1 + 3 * u * s * s * a2 + s * s * s
}
/** 拖尾淡出用 cubic-bezier(0.22, 0.61, 0.36, 1)：二分反解参数 s，再取 y */
function fadeEase(x: number) {
  let lo = 0, hi = 1, s = x
  for (let i = 0; i < 12; i++) {
    s = (lo + hi) / 2
    if (bez1(0.22, 0.36, s) < x) lo = s
    else hi = s
  }
  return bez1(0.61, 1, s)
}

function push(p: Particle) {
  particles.push(p)
  // 超出上限丢最旧的，快速甩动时才不会堆积
  const cap = Math.max(0, Math.round(props.maxParticles))
  while (particles.length > cap) particles.shift()
}

function spawnTrail(x: number, y: number, now: number) {
  if (Math.random() > props.density) return
  push({
    x: x + Math.random() * 10 - 5,
    y: y + Math.random() * 10 - 5,
    vx: pvx * 0.18 + Math.random() * 80 - 40,
    vy: pvy * 0.12 + Math.random() * 30 - 10,
    born: now,
    trail: true,
  })
}

function spawnAmbient(now: number) {
  if (now < nextAmbientAt) return
  nextAmbientAt = now + 1200
  if (props.density <= 0 || Math.random() > props.density) return
  push({ x: Math.random() * w, y: 0, vx: 0, vy: 0, born: now, trail: false })
}

function processMove(now: number) {
  if (!pending || !root.value) return
  const p = pending
  pending = null
  const r = root.value.getBoundingClientRect()
  const x = p.x - r.left, y = p.y - r.top
  // 指针在组件矩形外：不再产生拖尾，已有粒子继续完成寿命
  if (x < 0 || y < 0 || x > w || y > h) {
    lastPt = null
    distAcc = 0
    return
  }
  if (lastPt) {
    const dx = x - lastPt.x, dy = y - lastPt.y
    const dt = Math.max(1, now - lastNowMove) / 1000
    pvx = dx / dt
    pvy = dy / dt
    distAcc += Math.hypot(dx, dy)
    const fast = Math.hypot(pvx, pvy) > 800
    const step = fast ? 10 : 14
    while (distAcc >= step) {
      distAcc -= step
      for (let i = 0; i < (fast ? 2 : 1); i++) spawnTrail(x, y, now)
    }
  }
  lastNowMove = now
  lastPt = { x, y }
}
let lastNowMove = 0

function draw(now: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, w, h)
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]!
    const age = now - p.born
    const life = p.trail ? props.lifetime : 1800
    if (age >= life) {
      particles.splice(i, 1)
      continue
    }
    const t = age / life
    const secs = Math.min(0.05, age / 1000)
    if (p.trail) p.vx *= Math.pow(0.94, secs / 0.016) // 横向每 16ms 乘 0.94 阻尼
    p.vy += props.gravity * secs
    p.x += p.vx * secs
    p.y += p.vy * secs
    const alpha = p.trail ? 0.85 * (1 - fadeEase(t)) : 0.16 * (1 - t)
    if (alpha <= 0.004) continue
    const size = p.trail ? 3 - 1.4 * t : 2 - t
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.trail ? accent : soft
    ctx.beginPath()
    ctx.arc(p.x, p.y, size / 2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function tick(now: number) {
  frame = requestAnimationFrame(tick)
  processMove(now)
  spawnAmbient(now)
  draw(now)
  if (!particles.length && !pending && props.density <= 0) {
    cancelAnimationFrame(frame)
    frame = 0
  }
}

function ensureLoop() {
  if (reduced || !visible || !canvas.value) return
  if (!frame) {
    frame = requestAnimationFrame(tick)
  }
}

/** 减弱动态时只补一帧极淡的静态点，内容还在、不再自己动 */
function drawStatic() {
  if (!ctx) return
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = soft
  ctx.globalAlpha = 0.1
  for (let i = 0; i < 12; i++) {
    ctx.beginPath()
    ctx.arc(((i * 97) % 100) / 100 * w, ((i * 53) % 100) / 100 * h, 1, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function onMove(e: PointerEvent) {
  if (reduced) return
  pending = { x: e.clientX, y: e.clientY }
  ensureLoop()
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  readColors()
  ro = new ResizeObserver(([entry]) => {
    if (!entry || !canvas.value) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    w = Math.max(1, Math.round(entry.contentRect.width))
    h = Math.max(1, Math.round(entry.contentRect.height))
    canvas.value.width = Math.round(w * dpr)
    canvas.value.height = Math.round(h * dpr)
    ctx = canvas.value.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    readColors()
    if (reduced) drawStatic()
    else ensureLoop()
  })
  ro.observe(root.value!)
  // 滚出视口时停掉 rAF 和粒子生成，回到视口再续上
  io = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (!visible) {
      cancelAnimationFrame(frame)
      frame = 0
    } else {
      ensureLoop()
    }
  })
  io.observe(root.value!)
  mo = new MutationObserver(() => {
    readColors()
    if (reduced) drawStatic()
  })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
  window.addEventListener('pointermove', onMove)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onMove)
  ro?.disconnect()
  mo?.disconnect()
  io?.disconnect()
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  ctx = null
})
<\/script>

<template>
  <div ref="root" class="fx-pt">
    <canvas ref="canvas" class="fx-pt__canvas" aria-hidden="true"></canvas>
  </div>
</template>

<style scoped>
.fx-pt {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  /* 背景层不拦截点击，指针位置由 window 上的 pointermove 提供 */
  pointer-events: none;
  --fx-pt-accent: var(--fx-accent, #e5482d);
  --fx-pt-soft: var(--fx-line, #d9dce1);
}
.fx-pt__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
`;export{e as default};