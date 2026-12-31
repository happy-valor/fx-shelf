var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 点的数量，按容器面积自动封顶（约每 6000 px² 一个），0/1 时不画连线 */
    dotCount?: number
    /** 每帧基准速度（0.45 在 60 帧下约 27 px/s，800px 宽容器横穿约 30 秒），单个点在 0.6～1.4 倍间浮动 */
    speed?: number
    /** 两点距离小于该值时出现连线，单位 px；0 表示不连线 */
    connectDistance?: number
    /** 每个点最多连接的最近线数，控制网络密度；0 表示不连线 */
    maxConnections?: number
    /** 最近距离时连线的透明度，随距离线性淡出到 0 */
    lineOpacity?: number
  }>(),
  { dotCount: 48, speed: 0.45, connectDistance: 140, maxConnections: 3, lineOpacity: 0.35 },
)

const root = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
const RADIUS = 2

let dots: { x: number; y: number; dx: number; dy: number; rate: number }[] = []
const size = { w: 0, h: 0 }
let raf = 0
let lastT = 0
let hidden = false
let mq: MediaQueryList | undefined
let ro: ResizeObserver | undefined

function randomDot() {
  const a = Math.random() * Math.PI * 2
  return {
    x: RADIUS + Math.random() * Math.max(0, size.w - RADIUS * 2),
    y: RADIUS + Math.random() * Math.max(0, size.h - RADIUS * 2),
    dx: Math.cos(a),
    dy: Math.sin(a),
    rate: 0.6 + Math.random() * 0.8,
  }
}

function syncDots() {
  const cap = Math.max(0, Math.min(Math.floor(props.dotCount), Math.floor((size.w * size.h) / 6000)))
  while (dots.length < cap) dots.push(randomDot())
  if (dots.length > cap) dots.length = cap
  // 容器缩小后把旧点夹回边界内，点位置不重新生成，网络连续
  for (const d of dots) {
    d.x = Math.min(Math.max(d.x, RADIUS), Math.max(RADIUS, size.w - RADIUS))
    d.y = Math.min(Math.max(d.y, RADIUS), Math.max(RADIUS, size.h - RADIUS))
  }
}

function step(dt: number) {
  const maxX = Math.max(RADIUS, size.w - RADIUS)
  const maxY = Math.max(RADIUS, size.h - RADIUS)
  for (const d of dots) {
    const v = Math.max(0, props.speed) * d.rate * 0.06 * dt
    d.x += d.dx * v
    d.y += d.dy * v
    if (d.x < RADIUS) (d.x = RADIUS), (d.dx = -d.dx)
    else if (d.x > maxX) (d.x = maxX), (d.dx = -d.dx)
    if (d.y < RADIUS) (d.y = RADIUS), (d.dy = -d.dy)
    else if (d.y > maxY) (d.y = maxY), (d.dy = -d.dy)
  }
}

function draw() {
  const el = root.value, cv = canvas.value
  if (!el || !cv || size.w <= 0 || size.h <= 0) return
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const pw = Math.round(size.w * dpr)
  const ph = Math.round(size.h * dpr)
  if (cv.width !== pw) cv.width = pw
  if (cv.height !== ph) cv.height = ph
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size.w, size.h)
  // 画布里用不了 CSS 变量，每帧从根元素读出来，主题切换后颜色跟着变
  const cs = getComputedStyle(el)
  const lineColor = cs.getPropertyValue('--fx-line').trim() || 'currentColor'
  const accent = cs.getPropertyValue('--fx-accent').trim() || 'currentColor'
  const maxD = Math.max(0, props.connectDistance)
  const maxC = Math.max(0, Math.floor(props.maxConnections))
  const baseAlpha = Math.max(0, Math.min(1, props.lineOpacity))
  if (maxD > 0 && maxC > 0 && baseAlpha > 0 && dots.length > 1) {
    const n = dots.length
    // 每个点只留最近的 maxC 条，一条线两个端点各算一次，用键去重
    const pairs = new Map<number, { a: number; b: number; o: number }>()
    for (let i = 0; i < n; i++) {
      const near: { j: number; d: number }[] = []
      for (let j = 0; j < n; j++) {
        if (j === i) continue
        const d = Math.hypot(dots[i]!.x - dots[j]!.x, dots[i]!.y - dots[j]!.y)
        if (d < maxD) near.push({ j, d })
      }
      near.sort((p, q) => p.d - q.d)
      for (const p of near.slice(0, maxC)) {
        const a = Math.min(i, p.j)
        const b = Math.max(i, p.j)
        // 透明度随距离线性变化，靠近 maxD 时趋近 0，连线是渐显渐隐不是硬切
        pairs.set(a * n + b, { a, b, o: baseAlpha * (1 - p.d / maxD) })
      }
    }
    ctx.strokeStyle = accent
    ctx.lineWidth = 1
    for (const p of pairs.values()) {
      ctx.globalAlpha = p.o
      ctx.beginPath()
      ctx.moveTo(dots[p.a]!.x, dots[p.a]!.y)
      ctx.lineTo(dots[p.b]!.x, dots[p.b]!.y)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = lineColor
  for (const d of dots) {
    ctx.beginPath()
    ctx.arc(d.x, d.y, RADIUS, 0, Math.PI * 2)
    ctx.fill()
  }
}

function canRun() {
  return !hidden && !!mq && !mq.matches
}

function syncLoop() {
  if (canRun()) {
    if (!raf) {
      lastT = 0
      raf = requestAnimationFrame(tick)
    }
  } else if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
    draw()
  }
}

function tick(now: number) {
  if (!lastT) lastT = now
  // 切回后台标签页后 dt 会很大，钳住，点不会瞬移
  const dt = Math.min(50, now - lastT)
  lastT = now
  step(dt)
  draw()
  raf = requestAnimationFrame(tick)
}

function onVisibility() {
  hidden = document.hidden
  syncLoop()
}

function onMqChange() {
  syncLoop()
}

onMounted(() => {
  const el = root.value!
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  mq.addEventListener('change', onMqChange)
  document.addEventListener('visibilitychange', onVisibility)
  const measure = () => {
    const r = el.getBoundingClientRect()
    size.w = r.width
    size.h = r.height
    syncDots()
    draw()
  }
  measure()
  ro = new ResizeObserver(measure)
  ro.observe(el)
  syncLoop()
})

watch(
  () => [props.dotCount, props.speed, props.connectDistance, props.maxConnections, props.lineOpacity],
  () => {
    syncDots()
    if (!raf) draw()
  },
)

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  ro?.disconnect()
  mq?.removeEventListener('change', onMqChange)
  document.removeEventListener('visibilitychange', onVisibility)
})
<\/script>

<template>
  <!-- 纯装饰背景层：绝对定位铺满父容器，canvas 逐帧画，减弱动态时只留一帧静态点线 -->
  <div ref="root" class="fx-dotconn" aria-hidden="true">
    <canvas ref="canvas" class="fx-dotconn__canvas"></canvas>
  </div>
</template>

<style scoped>
.fx-dotconn {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background: var(--fx-surface, #fff);
}
.fx-dotconn__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
`;export{e as default};