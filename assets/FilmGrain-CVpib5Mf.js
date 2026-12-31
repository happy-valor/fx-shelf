var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 颗粒整体透明度，建议 0.05 到 0.45；越大越明显，超过容易像雪花 */
    intensity?: number
    /** 噪点换帧间隔毫秒；越小越闪，越大越安静 */
    interval?: number
    /** 6 秒内颗粒层沿 45° 漂移的 CSS 像素数；0 表示只换帧不漂移 */
    drift?: number
    /** 底层渐变角度，单位 deg */
    angle?: number
  }>(),
  { intensity: 0.22, interval: 110, drift: 3, angle: 160 },
)

const root = ref<HTMLDivElement>()
const driftEl = ref<HTMLDivElement>()
const probe = ref<HTMLSpanElement>()
const layerA = ref<HTMLDivElement>()
const layerB = ref<HTMLDivElement>()

// 强调色压到 38% 再过渡到底色：整块背景不过饱和，文字才有可读底子
const gradient = computed(
  () =>
    \`linear-gradient(\${props.angle}deg, \` +
    \`color-mix(in srgb, var(--fx-accent, #e5482d) 38%, var(--fx-surface, #fff)) 0%, \` +
    \`var(--fx-surface, #fff) 55%)\`,
)

const MAX_TILE = 128
let tile = MAX_TILE // 噪点平铺尺寸（CSS px），容器更小时按容器缩
let grain = [22, 24, 29] // 颗粒颜色：文字色与底色的中间调，主题切换后重读
let front: HTMLDivElement | null = null
let back: HTMLDivElement | null = null
let driftPx = 0 // 累计漂移，按平铺尺寸取模写进 transform，回到起点无缝
let shown = true
let raf = 0
let last = 0
let lastSwap = 0
let ro: ResizeObserver | null = null
let io: IntersectionObserver | null = null
let mo: MutationObserver | null = null
let mq: MediaQueryList | null = null

// 探针元素的 background-color 写了 color-mix()，读它的计算值就是解析好的 rgb，画布才认
function readGrain() {
  const el = probe.value
  if (!el) return
  const m = getComputedStyle(el).backgroundColor.match(/[\\d.]+/g)
  if (m && m.length >= 3) grain = [Number(m[0]), Number(m[1]), Number(m[2])]
}

// 高 DPI 下画布按 dpr 放大、每个颗粒占 dpr 个设备像素，再靠 background-size 映射回 1 CSS 像素
function makeNoise(): string {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
  const size = Math.max(16, Math.round(tile))
  const c = document.createElement('canvas')
  c.width = c.height = Math.floor(size * dpr)
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(c.width, c.height)
  const data = img.data
  const px = Math.max(1, Math.round(dpr))
  const cell = dpr > 1 ? px : dpr
  for (let i = 0; i < size * size; i++) {
    if (Math.random() >= 0.1) continue // 密度约 10%
    const x = Math.floor((i % size) * cell)
    const y = Math.floor(Math.floor(i / size) * cell)
    for (let dy = 0; dy < px; dy++) {
      for (let dx = 0; dx < px; dx++) {
        const o = ((y + dy) * c.width + x + dx) * 4
        data[o] = grain[0]!
        data[o + 1] = grain[1]!
        data[o + 2] = grain[2]!
        data[o + 3] = 255
      }
    }
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL()
}

function applyTile() {
  for (const el of [front, back]) {
    if (el) el.style.backgroundSize = \`\${Math.max(16, Math.round(tile))}px \${Math.max(16, Math.round(tile))}px\`
  }
}

// 交叉淡入淡出换帧：新种子先画到背后那层，再靠 80ms transition 互换透明度，不整层乱闪
function swap() {
  if (!front || !back) return
  back.style.backgroundImage = \`url(\${makeNoise()})\`
  front.style.opacity = '0'
  back.style.opacity = '1'
  const t = front
  front = back
  back = t
}

function setDrift() {
  if (!driftEl.value) return
  const o = (((driftPx % tile) + tile) % tile).toFixed(2)
  driftEl.value.style.transform = \`translate(\${o}px, \${o}px)\`
}

function loop(now: number) {
  raf = requestAnimationFrame(loop)
  const dt = Math.min(200, now - last) // 后台标签页回来后不跳一大段漂移
  last = now
  driftPx += (dt / 6000) * props.drift
  setDrift()
  if (props.interval > 0 && now - lastSwap >= props.interval) {
    lastSwap = now
    swap()
  }
}

function start() {
  if (raf || (mq && mq.matches)) return
  last = performance.now()
  lastSwap = last // 恢复后等满一个间隔再换帧，不重新跳帧
  raf = requestAnimationFrame(loop)
}

function stop() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

function onMotion() {
  if (mq?.matches) stop()
  else start()
}

onMounted(() => {
  const el = root.value
  if (!el) return
  front = layerA.value ?? null
  back = layerB.value ?? null
  if (!front || !back) return
  readGrain()
  const first = makeNoise()
  front.style.backgroundImage = \`url(\${first})\`
  back.style.backgroundImage = \`url(\${first})\`

  const measure = () => {
    const r = el.getBoundingClientRect()
    // 容器小于平铺尺寸时按容器生成，保证噪点仍完整覆盖
    const t = Math.max(16, Math.min(MAX_TILE, Math.floor(Math.min(r.width, r.height))))
    if (t !== tile) {
      tile = t
      applyTile()
      front!.style.backgroundImage = \`url(\${makeNoise()})\`
      back!.style.backgroundImage = \`url(\${makeNoise()})\`
    }
  }
  applyTile()
  measure()

  ro = new ResizeObserver(measure)
  ro.observe(el)
  io = new IntersectionObserver((entries) => {
    shown = entries[0]!.isIntersecting
    if (shown) start()
    else stop() // 不可见实例停掉 rAF，同页多个实例不空转
  })
  io.observe(el)
  mq = matchMedia('(prefers-reduced-motion: reduce)')
  mq.addEventListener('change', onMotion)
  // 主题多半改 html 的 class/style：变了就重读中间调、重画两层噪点
  mo = new MutationObserver(() => {
    readGrain()
    front!.style.backgroundImage = \`url(\${makeNoise()})\`
    back!.style.backgroundImage = \`url(\${makeNoise()})\`
  })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  start()
})

onBeforeUnmount(() => {
  stop()
  ro?.disconnect()
  io?.disconnect()
  mo?.disconnect()
  mq?.removeEventListener('change', onMotion)
})
<\/script>

<template>
  <div ref="root" class="fx-grain" aria-hidden="true">
    <div class="fx-grain__base" :style="{ background: gradient }" />
    <div ref="driftEl" class="fx-grain__drift" :style="{ opacity: intensity }">
      <div ref="layerA" class="fx-grain__layer" />
      <div ref="layerB" class="fx-grain__layer fx-grain__layer--back" />
    </div>
    <span ref="probe" class="fx-grain__probe" />
  </div>
</template>

<style scoped>
.fx-grain {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.fx-grain__base {
  position: absolute;
  inset: 0;
}
/* 四周多铺一个平铺尺寸：漂移取模后偏移不超过 tile，平移也不会露边 */
.fx-grain__drift {
  position: absolute;
  top: -128px;
  left: -128px;
  width: calc(100% + 256px);
  height: calc(100% + 256px);
}
.fx-grain__layer {
  position: absolute;
  inset: 0;
  background-repeat: repeat;
  opacity: 1;
  transition: opacity 80ms ease-in-out;
}
.fx-grain__layer--back {
  opacity: 0;
}
.fx-grain__probe {
  position: absolute;
  width: 0;
  height: 0;
  background-color: color-mix(in srgb, var(--fx-ink, #16181d) 50%, var(--fx-surface, #fff));
}
@media (prefers-reduced-motion: reduce) {
  .fx-grain__layer {
    transition: none;
  }
}
</style>
`;export{e as default};