var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 颗粒可见度，0 到 0.4；越大越明显，默认只让背景轻微发花 */
    intensity?: number
    /** 单个颗粒方格的 CSS 像素尺寸；越大颗粒越粗，越小越像细噪点 */
    grainSize?: number
    /** 新颗粒帧间隔毫秒；越小跳动越急 */
    frameInterval?: number
  }>(),
  { intensity: 0.12, grainSize: 2, frameInterval: 120 },
)

// 新帧淡入、旧帧淡出的时长：规格写死 40ms，不开放成参数
const FADE = 40

const root = ref<HTMLSpanElement>()
const canvas = ref<HTMLCanvasElement>()
// 颜色的取值探针：CSS 里写 var(--fx-ink, #16181d)，读回来已经是当前主题的 rgb，
// 组件被复制到没有定义 --fx-* 的页面里也能落到后备值
const probe = ref<HTMLSpanElement>()

let main: CanvasRenderingContext2D | null = null
let bufs: HTMLCanvasElement[] = []
let bctx: CanvasRenderingContext2D[] = []
let sheets: ImageData[] = []
let cols = 0
let rows = 0
let cell = 2
let cur = 0
let lastFrame = 0
let started = 0
// 淡入已经画完、当前画面就是最新一帧：省掉之后每帧的重复绘制
let settled = false
let raf = 0
let reduced = false
let ro: ResizeObserver | undefined
let mq: MediaQueryList | undefined

function rgb(value: string): [number, number, number] {
  const n = value.match(/[\\d.]+/g)
  // 读不到合法颜色时退回中灰，宁可颗粒淡一点也不要画布全黑
  if (!n || n.length < 3) return [128, 128, 128]
  return [Number(n[0]), Number(n[1]), Number(n[2])]
}

function layout() {
  const el = root.value
  const cv = canvas.value
  if (!el || !cv) return
  const cssW = el.clientWidth
  const cssH = el.clientHeight
  if (cssW <= 0 || cssH <= 0) return
  const dpr = window.devicePixelRatio || 1
  // 方格按 CSS 像素定尺寸，格数按设备像素算，高 DPI 下颗粒不会被放大成马赛克
  cell = Math.max(1, Math.round(Math.max(1, props.grainSize) * dpr))
  cols = Math.ceil((cssW * dpr) / cell)
  rows = Math.ceil((cssH * dpr) / cell)
  cv.width = Math.round(cssW * dpr)
  cv.height = Math.round(cssH * dpr)
  bufs.forEach((b, i) => {
    b.width = cols
    b.height = rows
    // 尺寸一变，旧 ImageData 不能再用，重建一份
    sheets[i] = bctx[i]!.createImageData(cols, rows)
  })
}

function fill(i: number) {
  const sheet = sheets[i]
  const el = probe.value
  if (!sheet || !el) return
  const cs = getComputedStyle(el)
  const colors: [number, number, number][] = [rgb(cs.color), rgb(cs.backgroundColor), rgb(cs.borderTopColor)]
  const amp = Math.min(0.4, Math.max(0, props.intensity)) * 255
  const data = sheet.data
  for (let p = 0; p < data.length; p += 4) {
    // 一半格子用文字色：深浅主题下都有暗下去或亮起来的颗粒；线条色、底色补中间调
    const c = colors[Math.random() < 0.5 ? 0 : Math.random() < 0.6 ? 1 : 2]!
    // 透明度每格独立随机，方格才会各自在亮暗之间跳，而不是整片平移
    const a = Math.random() * amp
    data[p] = c[0]
    data[p + 1] = c[1]
    data[p + 2] = c[2]
    data[p + 3] = a
  }
  bctx[i]!.putImageData(sheet, 0, 0)
}

function compose(t: number) {
  const ctx = main
  if (!ctx) return
  const cv = canvas.value!
  ctx.clearRect(0, 0, cv.width, cv.height)
  // 关掉平滑：每个方格保持硬边，才是颗粒而不是一层糊
  ctx.imageSmoothingEnabled = false
  const w = cols * cell
  const h = rows * cell
  ctx.globalAlpha = 1 - t
  ctx.drawImage(bufs[1 - cur]!, 0, 0, cols, rows, 0, 0, w, h)
  ctx.globalAlpha = t
  ctx.drawImage(bufs[cur]!, 0, 0, cols, rows, 0, 0, w, h)
  ctx.globalAlpha = 1
}

function newFrame(now: number) {
  cur = 1 - cur
  fill(cur)
  lastFrame = now
  started = now
  settled = false
}

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  if (reduced) return
  if (now - lastFrame >= Math.max(16, props.frameInterval)) newFrame(now)
  if (settled) return
  const t = Math.min(1, (now - started) / FADE)
  compose(t)
  if (t >= 1) settled = true
}

function drawStatic() {
  const now = performance.now()
  newFrame(now)
  compose(1)
  settled = true
}

function start() {
  if (raf) return
  // lastFrame 归零让下一帧立刻生成，恢复前台时不会空等一个间隔
  lastFrame = 0
  raf = requestAnimationFrame(tick)
}

function stop() {
  cancelAnimationFrame(raf)
  raf = 0
}

function onMQ() {
  reduced = mq?.matches ?? false
  if (reduced) {
    stop()
    drawStatic()
  } else {
    start()
  }
}

onMounted(() => {
  const el = root.value
  if (!el) return
  main = canvas.value!.getContext('2d')
  // 两份离屏画布交替做新旧帧，交叉淡入才不用重建整层 DOM
  bufs = [0, 1].map(() => document.createElement('canvas'))
  bctx = bufs.map((b) => b.getContext('2d')!)
  sheets = []
  layout()
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMQ)
  // 标签页隐藏时浏览器本来就不发 rAF，回到前台自动继续，不必再挂 visibilitychange
  ro = new ResizeObserver(() => {
    layout()
    if (reduced) drawStatic()
    else newFrame(performance.now())
  })
  ro.observe(el)
  if (reduced) drawStatic()
  else start()
})

watch(
  () => props.grainSize,
  () => {
    layout()
    if (reduced) drawStatic()
    else newFrame(performance.now())
  },
)

onBeforeUnmount(() => {
  stop()
  ro?.disconnect()
  mq?.removeEventListener('change', onMQ)
})
<\/script>

<template>
  <span ref="root" class="fx-grain" aria-hidden="true">
    <canvas ref="canvas" class="fx-grain__canvas"></canvas>
    <span ref="probe" class="fx-grain__probe"></span>
  </span>
</template>

<style scoped>
.fx-grain {
  position: absolute;
  inset: 0;
  /* 只是叠加颗粒，不吃事件也不影响内容排布 */
  pointer-events: none;
  overflow: hidden;
}
.fx-grain__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
.fx-grain__probe {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  color: var(--fx-ink, #16181d);
  background: var(--fx-surface, #fff);
  border: 1px solid var(--fx-line, #d9dce1);
}
</style>
`;export{e as default};