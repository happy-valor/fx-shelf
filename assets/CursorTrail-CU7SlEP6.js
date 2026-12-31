var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 拖尾保留的采样点数，越大线越长 */
    trailLength?: number
    /** 拖尾最粗处宽度，单位 px */
    maxWidth?: number
    /** 停止移动后拖尾收缩淡出时长，单位 ms */
    fadeDuration?: number
    /** 坐标平滑系数，越大拖尾越顺滑、越短 */
    smoothing?: number
  }>(),
  { trailLength: 28, maxWidth: 3, fadeDuration: 420, smoothing: 0.28 },
)
const root = ref<HTMLDivElement>(), canvas = ref<HTMLCanvasElement>()
type Pt = { x: number; y: number }
let ctx: CanvasRenderingContext2D | null = null
let ro: ResizeObserver | undefined
let mo: MutationObserver | undefined
let frame = 0, w = 0, h = 0
let reduced = false
let phase = 'idle'
let pts: Pt[] = []
let pointer: Pt | null = null
let lastRaw: Pt | null = null
let lastMoveAt = 0
let fadeStart = 0
// 静态提示的淡入淡出按时间插值，不靠逐帧系数，时长才真是 180ms
let hintFrom = 1
let hintTo = 1
let hintStart = 0
let trailColor = '', hintColor = ''
// 颜色默认值写在 <style> 的 var() 后备里，脚本只读自定义属性的解析结果
function readColors() {
  if (!root.value) return
  const cs = getComputedStyle(root.value)
  trailColor = cs.getPropertyValue('--fx-trail-accent')
  hintColor = cs.getPropertyValue('--fx-trail-mix')
}
function easeOut(t: number) { return 1 - (1 - t) * (1 - t) }
function hintValue(now: number) {
  return hintFrom + (hintTo - hintFrom) * easeOut(Math.min(1, (now - hintStart) / 180))
}
function setHint(target: number, now: number) {
  hintFrom = hintValue(now)
  hintTo = target
  hintStart = now
}
/** 逐段画一条线，每段的宽度和透明度由 u（0=头、1=尾）决定 */
function stroke(list: Pt[], color: string, at: (u: number) => [number, number]) {
  if (!ctx || list.length < 2) return
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  for (let i = 0; i < list.length - 1; i++) {
    const [lw, al] = at(i / (list.length - 1))
    if (al <= 0.005) continue
    ctx.globalAlpha = al
    ctx.lineWidth = Math.max(0.1, lw)
    ctx.beginPath()
    ctx.moveTo(list[i]!.x, list[i]!.y)
    ctx.lineTo(list[i + 1]!.x, list[i + 1]!.y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
function drawHint(now: number) {
  // 减弱动态时不淡入淡出，只留一条极细静态线
  const a = (reduced ? 1 : hintValue(now)) * 0.28
  if (a <= 0.005) return
  // 容器很窄时静态拖尾不超过宽度的 60%，免得顶到边缘
  const len = Math.min(160, w * 0.6)
  const mw = reduced ? Math.min(1, props.maxWidth) : props.maxWidth
  const list: Pt[] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    list.push({ x: (w - len) / 2 + len * t, y: h / 2 - Math.sin(t * Math.PI) * 10 })
  }
  stroke(list, hintColor, (u) => [mw * (1 - u) * (1 - u), a])
}
function drawTrail(now: number) {
  if (pts.length < 2) return
  // fade：从最远端向指针逐点收缩；leave：整条线一起淡出
  const t = Math.min(1, (now - fadeStart) / Math.max(1, props.fadeDuration))
  const span = phase === 'fade' ? 1 - easeOut(t) : 1
  const dim = phase === 'leave' ? 1 - easeOut(t) : 1
  if (span <= 0.01) return
  const dense: Pt[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!
    const b = pts[i + 1]!
    // 间距超过 18px 补点，快速移动拖尾才不会变成几段直线
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 18))
    for (let s = 0; s < n; s++) dense.push({ x: a.x + ((b.x - a.x) * s) / n, y: a.y + ((b.y - a.y) * s) / n })
  }
  dense.push({ ...pts[pts.length - 1]! })
  // 除以 span 把剩余路径归一，收缩时尾端宽度始终收到 0
  stroke(dense, trailColor, (u) => {
    const q = 1 - u / span
    return [props.maxWidth * q * q, 0.75 * q * dim]
  })
}
function draw(now: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, w, h)
  drawHint(now)
  if (!reduced && phase !== 'idle' && phase !== 'off') drawTrail(now)
}
function ensureLoop() {
  if (!frame) frame = requestAnimationFrame(tick)
}
function tick(now: number) {
  frame = requestAnimationFrame(tick)
  if (phase === 'live') {
    if (pointer) {
      if (!pts.length) pts = [{ ...pointer }]
      // 首点追指针、其余追前一点，链式插值让拖尾顺滑地跟在后面
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]!
        const target = i === 0 ? pointer : pts[i - 1]!
        p.x += (target.x - p.x) * props.smoothing
        p.y += (target.y - p.y) * props.smoothing
      }
      while (pts.length < Math.max(2, props.trailLength)) pts.push({ ...pts[pts.length - 1]! })
      if (pts.length > props.trailLength) pts.length = props.trailLength
    }
    if (now - lastMoveAt > 120) {
      phase = 'fade'
      fadeStart = now
    }
  } else if (phase === 'fade') {
    if (now - fadeStart >= props.fadeDuration) {
      // 指针还在容器里：收完回到中心静态拖尾
      pts = []
      phase = 'idle'
      setHint(1, now)
    }
  } else if (phase === 'leave') {
    if (now - fadeStart >= props.fadeDuration) {
      phase = 'off'
      pts = []
    }
  }
  draw(now)
  // 静止且提示过渡到位后停掉 rAF，不空转
  if ((phase === 'idle' && hintTo === 1 && hintValue(now) >= 0.999) || (phase === 'off' && hintValue(now) <= 0.001)) {
    cancelAnimationFrame(frame)
    frame = 0
    hintFrom = hintTo
  }
}
function onMove(e: PointerEvent) {
  // 触屏没有持续悬停的指针，拖尾只对鼠标/触控笔启用
  if (reduced || e.pointerType === 'touch' || !root.value) return
  const r = root.value.getBoundingClientRect()
  const x = e.clientX - r.left
  const y = e.clientY - r.top
  const now = performance.now()
  // 快速跳变断开拖尾，免得画出一条穿屏直线
  if (lastRaw && Math.hypot(x - lastRaw.x, y - lastRaw.y) > 240) pts = [{ x, y }]
  lastRaw = { x, y }
  pointer = { x, y }
  if (phase !== 'live') {
    if (phase === 'idle') setHint(0, now)
    phase = 'live'
  }
  lastMoveAt = now
  ensureLoop()
}
function onEnter() {
  // 离开后指针再进来，静态拖尾回来
  if (reduced || phase !== 'off' || !root.value) return
  phase = 'idle'
  lastRaw = null
  setHint(1, performance.now())
  ensureLoop()
}
function onLeave() {
  if (reduced) return
  // 指针已离开：不再回静态拖尾，整条线淡出
  phase = 'leave'
  fadeStart = performance.now()
  setHint(0, fadeStart)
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
    if (reduced) {
      draw(performance.now())
      return
    }
    // resize 时清空历史坐标，重新居中静态拖尾
    pts = []
    lastRaw = null
    pointer = null
    if (phase !== 'off') phase = 'idle'
    setHint(phase === 'off' ? 0 : 1, performance.now())
    ensureLoop()
  })
  ro.observe(root.value!)
  // 主题切换会改 --fx-* 变量，重读后补画一帧
  mo = new MutationObserver(() => {
    readColors()
    if (!frame) draw(performance.now())
  })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
})

onBeforeUnmount(() => {
  ro?.disconnect()
  mo?.disconnect()
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  ctx = null
})
<\/script>
<template>
  <div ref="root" class="fx-trail" @pointermove="onMove" @pointerenter="onEnter" @pointerleave="onLeave">
    <canvas ref="canvas" class="fx-trail__canvas" aria-hidden="true"></canvas>
    <div class="fx-trail__content"><slot /></div>
  </div>
</template>
<style scoped>
.fx-trail {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  /* 画布用不了 var() 后备，先把颜色固化成能被 getComputedStyle 读到的自定义属性 */
  --fx-trail-accent: var(--fx-accent, #e5482d);
  --fx-trail-mix: color-mix(in srgb, var(--fx-accent, #e5482d) 55%, var(--fx-line, #d9dce1));
}
.fx-trail__canvas {
  /* 背景层：覆盖容器但不挡指针，内容在其上方保持可读 */
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.fx-trail__content {
  position: relative;
  height: 100%;
}
</style>
`;export{e as default};