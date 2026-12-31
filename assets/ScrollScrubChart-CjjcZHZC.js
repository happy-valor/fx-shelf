var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 折线数据，至少 2 个点，少于 2 个时只显示空状态 */
    data?: number[]
    /** 折线粗细，单位 px */
    strokeWidth?: number
    /** 当前游标圆点半径，单位 px */
    dotRadius?: number
    /** 未擦洗折线轨道的透明度，用于让图表不滚动时也能被识别 */
    trackOpacity?: number
    /** 擦洗进度平滑系数，0 到 1，越大越跟手，越小越顺滑 */
    smoothing?: number
    /** 是否显示游标和当前数值 */
    showCursor?: boolean
  }>(),
  { data: () => [], strokeWidth: 2, dotRadius: 3, trackOpacity: 0.18, smoothing: 0.12, showCursor: true },
)

const H = 140
const PAD_X = 10
const PAD_TOP = 28
const PAD_BOTTOM = 14

const root = ref<HTMLDivElement>()
const scrub = ref<SVGPathElement>()
const dot = ref<SVGCircleElement>()
const ring = ref<SVGCircleElement>()
const label = ref<SVGTextElement>()

const width = ref(0)

let scroller: HTMLElement | Window = window
let ro: ResizeObserver | null = null
let scrollRaf = 0, chaseRaf = 0
let targetP = 0, currentP = 0
let valueShown = 0, valueTarget = 0, valueFrom = 0, valueStart = 0
let inited = false, reduced = false

const stats = computed(() => {
  if (props.data.length < 2) return null
  const lo = Math.min(...props.data), hi = Math.max(...props.data)
  return { lo, span: hi - lo || 1 }
})

// 坐标按容器实测宽生成，SVG 缩放比例为 1，线宽和圆点才不会跟着拉伸
const points = computed(() => {
  const s = stats.value
  if (!s || width.value <= 0) return []
  const n = props.data.length
  return props.data.map((v, i) => ({
    x: PAD_X + (i * (width.value - PAD_X * 2)) / (n - 1),
    y: PAD_TOP + (1 - (v - s.lo) / s.span) * (H - PAD_TOP - PAD_BOTTOM),
  }))
})

const dLine = computed(() =>
  points.value.map((p, i) => \`\${i ? 'L' : 'M'}\${p.x.toFixed(1)} \${p.y.toFixed(1)}\`).join(' '),
)

function findScroller(el: HTMLElement | null): HTMLElement | Window {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) return n
  }
  return window
}

function measure() {
  const el = root.value
  if (!el || points.value.length < 2) return
  const rect = el.getBoundingClientRect()
  const isWin = scroller === window
  const viewTop = isWin ? 0 : (scroller as HTMLElement).getBoundingClientRect().top
  const viewH = isWin ? window.innerHeight : (scroller as HTMLElement).clientHeight
  // 组件整体不在可视范围就跳过，隐藏图表不空转
  if (rect.bottom <= viewTop || rect.top >= viewTop + viewH) return
  // 组件顶部到视口底部为 0，组件底部离开视口顶部为 1，全程正好「组件高度 + 一屏高度」
  targetP = Math.min(1, Math.max(0, (viewTop + viewH - rect.top) / (viewH + rect.height)))
}

function cursorAt(p: number) {
  const path = scrub.value
  const len = path?.getTotalLength?.() ?? 0
  // 浏览器不支持 getPointAtLength 或路径长度为 0 时，退化成按数据点索引插值
  if (path && len > 0 && typeof path.getPointAtLength === 'function') {
    const pt = path.getPointAtLength(len * p)
    return { x: pt.x, y: pt.y }
  }
  const pts = points.value
  const f = p * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.max(0, Math.floor(f)))
  const t = f - i
  const a = pts[i]!, b = pts[i + 1]!
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

function apply(now: number) {
  const el = root.value
  if (!el || points.value.length < 2) return
  // pathLength 归一到 100，dashoffset 直接按百分比算，不用管真实弧长
  el.style.setProperty('--fx-ssc-off', String(100 * (1 - currentP)))
  const pos = cursorAt(currentP)
  // 半径也走属性：CSS 几何属性在旧浏览器不支持
  dot.value?.setAttribute('r', String(props.dotRadius))
  ring.value?.setAttribute('r', String(props.dotRadius + 2.5))
  dot.value?.setAttribute('cx', pos.x.toFixed(1))
  dot.value?.setAttribute('cy', pos.y.toFixed(1))
  ring.value?.setAttribute('cx', pos.x.toFixed(1))
  ring.value?.setAttribute('cy', pos.y.toFixed(1))
  const v = valueShownAtY(pos.y)
  if (!inited) {
    inited = true
    valueShown = valueTarget = v
  } else if (Math.abs(v - valueTarget) > 0.5) {
    // 目标值变了才重启 80ms easeOutCubic，滚动时数字不跳变
    valueFrom = valueShown
    valueTarget = v
    valueStart = now
  }
  const k = Math.min(1, (now - valueStart) / 80)
  valueShown = valueTarget + (valueFrom - valueTarget) * (1 - k) ** 3
  if (label.value) {
    label.value.textContent = Math.round(valueShown).toLocaleString('zh-CN')
    label.value.setAttribute('x', String(Math.min(Math.max(pos.x, 30), Math.max(30, width.value - 30))))
    label.value.setAttribute('y', String(Math.max(14, pos.y - 12)))
  }
}

function valueShownAtY(y: number) {
  const s = stats.value!
  return s.lo + (1 - (y - PAD_TOP) / (H - PAD_TOP - PAD_BOTTOM)) * s.span
}

function tick() {
  const diff = targetP - currentP
  if (Math.abs(diff) < 0.002) {
    currentP = targetP
    apply(performance.now())
    chaseRaf = 0
    return
  }
  currentP += diff * Math.min(1, Math.max(0, props.smoothing))
  apply(performance.now())
  chaseRaf = requestAnimationFrame(tick)
}

function onScroll() {
  if (scrollRaf) return
  // 高频滚动合并到一帧里量一次
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0
    measure()
    if (reduced || props.smoothing <= 0) {
      currentP = targetP
      apply(performance.now())
    } else if (!chaseRaf) {
      chaseRaf = requestAnimationFrame(tick)
    }
  })
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  scroller = findScroller(root.value!.parentElement)
  scroller.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  width.value = root.value!.clientWidth
  ro = new ResizeObserver(() => { width.value = root.value!.clientWidth })
  ro.observe(root.value!)
  onScroll()
})

// 数据或宽度变了路径会重建，等 DOM 更新完再按当前进度重画游标
watch(dLine, () => apply(performance.now()), { flush: 'post' })

onBeforeUnmount(() => {
  scroller.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  ro?.disconnect()
  cancelAnimationFrame(scrollRaf)
  cancelAnimationFrame(chaseRaf)
})
<\/script>

<template>
  <div ref="root" class="fx-ssc" :style="{ '--fx-ssc-sw': \`\${strokeWidth}px\` }">
    <svg v-if="points.length >= 2" class="fx-ssc__svg" :width="width" :height="H" :viewBox="\`0 0 \${width} \${H}\`" role="img" aria-label="滚动擦洗折线图">
      <path class="fx-ssc__track" :d="dLine" :opacity="trackOpacity" />
      <path ref="scrub" class="fx-ssc__scrub" :d="dLine" pathLength="100" />
      <template v-if="showCursor">
        <circle ref="ring" class="fx-ssc__ring" />
        <circle ref="dot" class="fx-ssc__dot" />
        <text ref="label" class="fx-ssc__value"></text>
      </template>
    </svg>
    <p v-else class="fx-ssc__empty">暂无数据</p>
  </div>
</template>

<style scoped>
.fx-ssc {
  position: relative;
  width: 100%;
}
.fx-ssc__svg {
  display: block;
  max-width: 100%;
}
.fx-ssc__track {
  fill: none;
  stroke: var(--fx-line, #d9dce1);
  stroke-width: var(--fx-ssc-sw);
}
.fx-ssc__scrub {
  fill: none;
  stroke: var(--fx-accent, #e5482d);
  stroke-width: var(--fx-ssc-sw);
  stroke-dasharray: 100;
  stroke-dashoffset: var(--fx-ssc-off, 100);
}
.fx-ssc__ring {
  fill: var(--fx-surface, #fff);
  stroke: var(--fx-line, #d9dce1);
  stroke-width: 1.5;
}
.fx-ssc__dot {
  fill: var(--fx-accent, #e5482d);
}
.fx-ssc__value {
  font-size: 12px;
  font-weight: 600;
  fill: var(--fx-ink, #16181d);
  text-anchor: middle;
  font-variant-numeric: tabular-nums;
}
.fx-ssc__empty {
  margin: 0;
  padding: 56px 0;
  text-align: center;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  /* 擦洗由 JS 按滚动位置直接落位（matchMedia 已判断），这里保证没有任何补间残留 */
  .fx-ssc__scrub {
    transition: none;
  }
}
</style>
`;export{e as default};