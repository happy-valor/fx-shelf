var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 指针影响半径，单位 px */
    radius?: number
    /** 未受指针影响时的字重 */
    baseWeight?: number
    /** 离指针最近处的字重 */
    maxWeight?: number
    /** 离指针最近处的额外放大比例 */
    maxScale?: number
    /** 每帧向目标值靠近的比例，越大越跟手 */
    smoothing?: number
  }>(),
  { radius: 140, baseWeight: 400, maxWeight: 800, maxScale: 1.12, smoothing: 0.18 },
)

interface Char {
  el: HTMLSpanElement
  cx: number
  cy: number
  /** 空格不缩放，避免波浪经过时段落宽度抖动 */
  fixed: boolean
  w: number
  s: number
  tw: number
  ts: number
}

const host = ref<HTMLSpanElement>()
let chars: Char[] = []
let frame = 0
let px = 0
let py = 0
let lastMove = -Infinity
let inside = false
let ro: ResizeObserver | null = null

function measure() {
  const el = host.value
  if (!el) return
  const r = el.getBoundingClientRect()
  for (const c of chars) {
    const b = c.el.getBoundingClientRect()
    c.cx = b.left + b.width / 2 - r.left
    c.cy = b.top + b.height / 2 - r.top
  }
}

function loop() {
  const el = host.value
  if (!el) return
  // 指针停下 150ms 后目标全部回 base，离开组件同理，都走同一条平滑曲线
  const active = inside && performance.now() - lastMove <= 150
  const r = el.getBoundingClientRect()
  let settling = false
  for (const c of chars) {
    if (c.fixed) continue
    let influence = 0
    if (active) {
      const d = Math.hypot(c.cx - (px - r.left), c.cy - (py - r.top))
      const t = Math.min(Math.max(1 - d / props.radius, 0), 1)
      influence = t * t * (3 - 2 * t)
    }
    c.tw = props.baseWeight + (props.maxWeight - props.baseWeight) * influence
    c.ts = 1 + (props.maxScale - 1) * influence
    c.w += (c.tw - c.w) * props.smoothing
    c.s += (c.ts - c.s) * props.smoothing
    if (Math.abs(c.tw - c.w) > 0.5 || Math.abs(c.ts - c.s) > 0.001) settling = true
    const w = String(Math.round(c.w))
    c.el.style.fontWeight = w
    c.el.style.fontVariationSettings = \`"wght" \${w}\`
    c.el.style.transform = c.s === 1 ? '' : \`scale(\${c.s.toFixed(3)})\`
  }
  frame = settling || active ? requestAnimationFrame(loop) : 0
}

function onMove(e: PointerEvent) {
  px = e.clientX
  py = e.clientY
  inside = true
  lastMove = performance.now()
  if (!frame) frame = requestAnimationFrame(loop)
}

function onLeave() {
  inside = false
}

onMounted(() => {
  const el = host.value
  if (!el) return
  el.style.fontWeight = String(props.baseWeight)
  // 减弱动态时不拆字、不监听，内容以 base 字重原样呈现
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const raw = el.textContent ?? ''
  el.textContent = ''
  chars = [...raw].map((ch) => {
    const span = document.createElement('span')
    span.className = 'fx-vw__ch'
    span.textContent = ch
    el.appendChild(span)
    return { el: span, cx: 0, cy: 0, fixed: /\\s/.test(ch), w: props.baseWeight, s: 1, tw: props.baseWeight, ts: 1 }
  })
  measure()
  // resize / 换行后字符中心会变，重新量一遍
  ro = new ResizeObserver(measure)
  ro.observe(el)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', onLeave)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  ro?.disconnect()
  const el = host.value
  if (el) {
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerleave', onLeave)
  }
})
<\/script>

<template>
  <span ref="host" class="fx-vw"><slot /></span>
</template>

<style scoped>
.fx-vw {
  display: inline-block;
  color: var(--fx-ink, #16181d);
  /* 行高留余量，字放大时不被裁切 */
  line-height: 1.5;
  /* 空格包进 span 后仍要占宽 */
  white-space: pre-wrap;
}
.fx-vw__ch {
  display: inline-block;
  transform-origin: center;
}
@media (prefers-reduced-motion: reduce) {
  .fx-vw__ch {
    transform: none;
    font-variation-settings: normal;
  }
}
</style>
`;export{e as default};