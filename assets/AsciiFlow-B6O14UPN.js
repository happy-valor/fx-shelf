var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 每个 ASCII 字符格子的像素大小，越小背景越密 */
    cellSize?: number
    /** 指针影响半径，决定字符被推开的范围 */
    influenceRadius?: number
    /** 指针停下后，字符密度恢复原状所需时间 */
    recoveryDuration?: number
    /** 不操作时背景字符密度缓慢流动的速度 */
    ambientSpeed?: number
  }>(),
  { cellSize: 14, influenceRadius: 120, recoveryDuration: 900, ambientSpeed: 1 },
)

const CHARS = [' ', '.', ':', '+', '/', 'o', 'x'] // 密度从低到高
const TAU = Math.PI * 2
const AMBIENT_MS = 18000 // 一个明显的密度场循环
const MAX_CELLS = 3200 // 格子数超过就自动加大 cellSize，保证移动不掉帧
const TRAIL_MS = 500 // 拖尾采样点存活时间

const root = ref<HTMLCanvasElement>()
let ctx: CanvasRenderingContext2D | null = null
let ro: ResizeObserver | null = null
let mo: MutationObserver | null = null
let mq: MediaQueryList | null = null
let raf = 0
let w = 0, h = 0, cols = 0, rows = 0
let eff = 14 // 实际格距（性能上限触发后会比 cellSize 大）
let cur: Uint8Array = new Uint8Array(0) // 每格当前字符序号，只重画变了的格子
let ink = '', surface = ''
let phase = 0 // 环境周期按累计时间推进，resize 不清零，字符不跳变
let last = 0, lastAmbient = 0, lastSample = 0
// 指针影响：sx/sy 是影响中心，stoppedAt / leftAt 分别标记"停下"和"已离开边界"
let infl: null | { sx: number; sy: number; movedAt: number; stoppedAt: number; leftAt: number } = null
let trail: { x: number; y: number; t: number; r: number; s: number }[] = []

// canvas 自身用 var() 上色，画布填充要读计算值，主题切换后重读、不缓存旧色
function readColors() {
  const el = root.value
  if (!el) return
  const cs = getComputedStyle(el)
  ink = cs.color
  surface = cs.backgroundColor
}

// 环境密度场：横波 + 纵波 + 斜波叠加出明暗带，再挖一个随周期游走的圆形暗区
function ambient(cx: number, cy: number, p: number) {
  const r = Math.hypot(cx - (w / 2 + Math.sin(p) * w * 0.3), cy - (h / 2 + Math.cos(p * 0.8) * h * 0.3))
  return 0.5 + 0.22 * Math.sin(cx * 0.045 + p) + 0.16 * Math.sin(cy * 0.062 - p * 0.7) +
    0.14 * Math.sin((cx + cy) * 0.033 + p * 1.3) - 0.3 * Math.max(0, 1 - r / (Math.min(w, h) * 0.42))
}

// 指针扰动（负数 = 变疏）：空洞变疏、65% 半径处一圈变密、后方拖尾变疏
function disturb(cx: number, cy: number, now: number) {
  let add = 0
  if (infl) {
    let g = infl.leftAt ? Math.max(0, 1 - (now - infl.leftAt) / 600) : 1 // 离开边界后 600ms 淡出
    const pd = Math.hypot(cx - infl.sx, cy - infl.sy)
    if (infl.stoppedAt) {
      // 停下后按 easeOutCubic 整体衰减，再以约 140px/s 的波前从停点向外恢复
      const age = now - infl.stoppedAt
      const u = Math.min(1, age / Math.max(1, props.recoveryDuration))
      g *= (1 - u) ** 3 * (1 - Math.max(0, Math.min(1, (age * 0.14 - pd + 40) / 80)))
    }
    const R = Math.max(1, props.influenceRadius)
    if (pd < R) {
      add -= g * (1 - pd / R) ** 1.2
      const t = pd / R - 0.65
      add += g * 0.4 * Math.exp(-(t * t) / 0.016) // 被向外推开的一圈变密
    }
  }
  for (const tp of trail) {
    const dd = Math.hypot(cx - tp.x, cy - tp.y)
    if (dd < tp.r) add -= tp.s * (1 - dd / tp.r)
  }
  return add
}
// 密度经阈值切成字符序号（不用颜色表达明暗），和当前不一样才重画这一格
function recompute(x0: number, y0: number, x1: number, y1: number, now: number) {
  if (!ctx) return
  const p = phase * TAU
  for (let gy = y0; gy <= y1; gy++)
    for (let gx = x0; gx <= x1; gx++) {
      const cx = (gx + 0.5) * eff
      const cy = (gy + 0.5) * eff
      const d = ambient(cx, cy, p) + disturb(cx, cy, now)
      const i = Math.round(Math.max(0, Math.min(1, d)) * 6)
      if (cur[gy * cols + gx] === i) continue
      cur[gy * cols + gx] = i
      ctx.fillStyle = surface; ctx.fillRect(gx * eff, gy * eff, eff, eff)
      if (i > 0) {
        ctx.fillStyle = ink
        ctx.fillText(CHARS[i]!, gx * eff + eff / 2, gy * eff + eff / 2)
      }
    }
}

// 减弱动态 / resize 兜底：整幅重铺底色后按当前周期重画一遍字符
function repaintAll() {
  if (!ctx) return
  ctx.fillStyle = surface
  ctx.fillRect(0, 0, w, h)
  cur.fill(0)
  recompute(0, 0, cols - 1, rows - 1, performance.now())
}

// 影响区 + 拖尾的包围盒（格子坐标），每帧只重算这一块，其余按环境周期更新
function dirtyBox(now: number) {
  if (trail.length === 0 && (!infl || (infl.leftAt && now - infl.leftAt > 600))) return null
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  const R = infl ? Math.max(1, props.influenceRadius) : 0
  if (infl) { x0 = infl.sx - R; x1 = infl.sx + R; y0 = infl.sy - R; y1 = infl.sy + R }
  for (const tp of trail) {
    x0 = Math.min(x0, tp.x - tp.r); x1 = Math.max(x1, tp.x + tp.r)
    y0 = Math.min(y0, tp.y - tp.r); y1 = Math.max(y1, tp.y + tp.r)
  }
  return [Math.max(0, Math.floor(x0 / eff)), Math.max(0, Math.floor(y0 / eff)),
    Math.min(cols - 1, Math.ceil(x1 / eff)), Math.min(rows - 1, Math.ceil(y1 / eff))]
}

function loop(now: number) {
  raf = requestAnimationFrame(loop)
  const dt = Math.min(200, now - last) // 后台标签页回来不跳一大段
  last = now
  phase += (dt / AMBIENT_MS) * Math.max(0, props.ambientSpeed)
  if (trail.length && now - trail[0]!.t > TRAIL_MS) trail.shift()
  if (infl) {
    // pointermove 停发就是"停下"，没有事件可判，只能在循环里补
    if (!infl.leftAt && !infl.stoppedAt && now - infl.movedAt > 150) infl.stoppedAt = now
    const done = (infl.stoppedAt && now - infl.stoppedAt > props.recoveryDuration + 40) || (infl.leftAt && now - infl.leftAt > 600)
    if (done && trail.length === 0) infl = null // 恢复完 / 淡出完就放手，别每帧白算
  }
  if (now - lastAmbient >= 120) {
    lastAmbient = now
    recompute(0, 0, cols - 1, rows - 1, now) // 环境场约 8 步/秒，字符切换已经够顺
  }
  const box = dirtyBox(now)
  if (box) recompute(box[0]!, box[1]!, box[2]!, box[3]!, now)
}

function start() {
  if (raf || mq?.matches) return // 减弱动态下不循环，只留静态网格
  last = performance.now()
  raf = requestAnimationFrame(loop)
}

function stop() { cancelAnimationFrame(raf); raf = 0 }

function measure() {
  const el = root.value
  if (!el) return
  const r = el.getBoundingClientRect()
  w = Math.max(1, r.width)
  h = Math.max(1, r.height)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  ctx = el.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0) // 高 DPI 按 dpr 缩放，字符边缘保持清晰
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  eff = Math.max(4, props.cellSize)
  eff = Math.max(eff, Math.round(Math.sqrt((w * h) / MAX_CELLS))) // 格子太多就加大格距
  ctx.font = \`\${Math.round(eff * 0.92)}px ui-monospace, Menlo, Consolas, monospace\`
  cols = Math.max(1, Math.floor(w / eff)) // 容器再小也至少渲染一个字符
  rows = Math.max(1, Math.floor(h / eff))
  cur = new Uint8Array(cols * rows)
  readColors()
  if (mq?.matches) repaintAll()
  else { ctx.fillStyle = surface; ctx.fillRect(0, 0, w, h) }
}

function onMove(e: PointerEvent) {
  if (!root.value || mq?.matches) return
  const r = root.value.getBoundingClientRect()
  const x = e.clientX - r.left
  const y = e.clientY - r.top
  const now = performance.now()
  if (!infl) {
    trail = [] // 新的影响从进入点开始，不继承旧拖尾
    infl = { sx: x, sy: y, movedAt: now, stoppedAt: 0, leftAt: 0 }
  } else {
    if (infl.leftAt) trail = []
    const dt = Math.max(8, now - (infl.stoppedAt || lastSample || now))
    const speed = Math.hypot(x - infl.sx, y - infl.sy) / dt // px/ms
    // 拖尾沿移动方向后方铺 80～140px，强度随速度增加、封顶基础密度 85%
    if (now - lastSample > 50) {
      lastSample = now
      if (speed > 0.18) trail.push({ x: infl.sx, y: infl.sy, t: now, r: 80 + Math.min(60, speed * 140), s: Math.min(0.85, speed * 0.9) })
    }
    infl.leftAt = 0
    infl.stoppedAt = speed > 0.05 ? 0 : now
    infl.movedAt = now
    infl.sx = x
    infl.sy = y
  }
}

function onLeave() {
  if (infl && !infl.leftAt) infl.leftAt = performance.now()
}

onMounted(() => {
  const el = root.value
  if (!el) return
  measure()
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', onLeave)
  ro = new ResizeObserver(measure)
  ro.observe(el)
  mq = matchMedia('(prefers-reduced-motion: reduce)')
  mq.addEventListener('change', onMotion)
  // 主题多半改 html 的 class/style：变了就重读颜色重画
  mo = new MutationObserver(() => {
    readColors()
    if (mq?.matches) repaintAll()
    else recompute(0, 0, cols - 1, rows - 1, performance.now())
  })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  if (mq.matches) repaintAll()
  else start()
})

function onMotion() {
  if (mq?.matches) {
    stop()
    repaintAll() // 静态字符网格：密度场停在当前周期
  } else start()
}

onBeforeUnmount(() => {
  stop()
  ro?.disconnect()
  mo?.disconnect()
  mq?.removeEventListener('change', onMotion)
  const el = root.value
  el?.removeEventListener('pointermove', onMove)
  el?.removeEventListener('pointerleave', onLeave)
})
<\/script>

<template>
  <!-- 纯装饰背景，字符内容不进朗读 -->
  <canvas ref="root" class="fx-flow" aria-hidden="true" />
</template>

<style scoped>
.fx-flow {
  display: block;
  width: 100%;
  height: 100%;
  color: var(--fx-ink, #16181d);
  background: var(--fx-surface, #fff);
}
</style>
`;export{e as default};