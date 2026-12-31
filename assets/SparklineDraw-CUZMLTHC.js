var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 折线数据点，按时间或顺序排列 */
    data: number[]
    /** 游标沿折线滑动到目标点的时长，单位毫秒 */
    duration?: number
    /** 折线描边粗细 */
    strokeWidth?: number
    /** 折线下方面积填充的透明度，0 表示只显示线条 */
    areaOpacity?: number
  }>(),
  { data: () => [12, 18, 15, 22, 19, 26, 24], duration: 240, strokeWidth: 2, areaOpacity: 0.12 },
)

const PAD = 0.12 // 上下留白比例，避免最高/最低点贴边
const NARROW = 140 // 窄于此宽度时隐藏数值标签，防止标签溢出

const root = ref<HTMLDivElement>()
const labelEl = ref<HTMLDivElement>()
const size = ref({ w: 0, h: 0 })
const hovering = ref(false)
const activeIndex = ref(0)
const cur = ref({ x: 0, y: 0 })

let raf = 0
let cursorS = 0 // 游标在折线上的弧长位置

// cubic-bezier(0.22, 1, 0.36, 1)：末段减速，游标稳稳停在数据点上
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3
  return (x: number) => {
    let lo = 0, hi = 1, t = x
    for (let i = 0; i < 20; i++) {
      t = (lo + hi) / 2
      if (at(x1, x2, t) < x) lo = t
      else hi = t
    }
    return at(y1, y2, t)
  }
}
const ease = bezier(0.22, 1, 0.36, 1)

const geom = computed(() => {
  const { w, h } = size.value
  const n = props.data.length
  if (!w || !h || !n) return null
  const padX = Math.max(props.strokeWidth, 4) // 留出描边半径，端点不被裁掉
  const min = Math.min(...props.data)
  const max = Math.max(...props.data)
  const top = h * PAD
  const bottom = h * (1 - PAD)
  const pts = props.data.map((v, i) => ({
    x: n === 1 ? w / 2 : padX + (i / (n - 1)) * (w - padX * 2),
    y: max === min ? h / 2 : bottom - ((v - min) / (max - min)) * (bottom - top), // 数值全相同时避免除零，折线垂直居中
  }))
  const lens = [0] // 各点到起点的折线弧长
  for (let i = 1; i < n; i++) lens.push(lens[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y))
  return { pts, lens, total: lens[n - 1]! }
})

const baseY = computed(() => size.value.h)
const linePath = computed(() => geom.value?.pts.map((p, i) => \`\${i ? 'L' : 'M'}\${p.x} \${p.y}\`).join('') ?? '')
const areaPath = computed(() => {
  const g = geom.value
  if (!g || g.pts.length < 2) return ''
  return \`\${linePath.value} L\${g.pts[g.pts.length - 1]!.x} \${baseY.value} L\${g.pts[0]!.x} \${baseY.value} Z\`
})

// 按弧长插值，游标沿线段走，而不是两点间抄近路
function pointAt(s: number) {
  const g = geom.value!
  const clamped = Math.min(Math.max(s, 0), g.total)
  let i = 1
  while (i < g.lens.length - 1 && g.lens[i]! < clamped) i++
  const from = g.pts[i - 1]!
  const to = g.pts[i] ?? from
  const seg = g.lens[i]! - g.lens[i - 1]!
  const k = seg ? (clamped - g.lens[i - 1]!) / seg : 1
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
}

function snap(i: number) {
  const g = geom.value
  if (!g) return
  cursorS = g.lens[i]!
  cur.value = { ...g.pts[i]! }
}

function slideTo(i: number) {
  const g = geom.value
  if (!g) return
  const from = cursorS
  const to = g.lens[i]!
  if (from === to || !g.total || matchMedia('(prefers-reduced-motion: reduce)').matches) return snap(i)
  // 新目标从游标当前位置开始插值，不等上一段动画结束
  cancelAnimationFrame(raf)
  const t0 = performance.now()
  const dur = Math.max(props.duration, 1)
  const step = (now: number) => {
    const p = Math.min((now - t0) / dur, 1)
    cur.value = pointAt(from + (to - from) * ease(p))
    if (p < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}

// 越过相邻两点的中点才换索引，指针轻微抖动不会让数值来回跳
function nearest(px: number) {
  const g = geom.value!
  let i = 0
  while (i < g.pts.length - 1 && px > (g.pts[i]!.x + g.pts[i + 1]!.x) / 2) i++
  return i
}

function onMove(e: PointerEvent) {
  if (!geom.value || e.pointerType === 'touch') return // 触屏没有真正的悬停，保持静态折线
  const i = nearest(e.clientX - root.value!.getBoundingClientRect().left)
  if (!hovering.value) {
    hovering.value = true
    activeIndex.value = i
    snap(i) // 进入时直接定位到最近数据点，不滑动
  } else if (i !== activeIndex.value) {
    activeIndex.value = i
    slideTo(i)
  }
}

function onLeave() {
  hovering.value = false
  cancelAnimationFrame(raf) // 立即取消游标动画，不残留中间位置
  raf = 0
}

let ro: ResizeObserver | undefined
onMounted(() => {
  ro = new ResizeObserver(([entry]) => {
    size.value = { w: entry!.contentRect.width, h: entry!.contentRect.height }
    if (hovering.value) snap(activeIndex.value) // 正在悬停时按新尺寸立即重定位，不播长动画
  })
  ro.observe(root.value!)
})

const text = computed(() => props.data[activeIndex.value]?.toLocaleString('en-US') ?? '')
const labelStyle = computed(() => {
  const half = (labelEl.value?.offsetWidth || 36) / 2
  const below = cur.value.y < (labelEl.value?.offsetHeight || 20) + 16 // 靠近顶部时标签移到游标下方
  return {
    left: \`\${Math.max(Math.min(cur.value.x, Math.max(size.value.w - half, half)), half)}px\`, // 靠左右边缘时向内偏移
    top: \`\${below ? cur.value.y + 10 : cur.value.y - 10}px\`,
    transform: below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
  }
})

onBeforeUnmount(() => {
  ro?.disconnect()
  cancelAnimationFrame(raf)
})
<\/script>

<template>
  <div ref="root" class="fx-spark" :class="{ 'is-hover': hovering, 'is-narrow': size.w > 0 && size.w < NARROW }" @pointermove="onMove" @pointerleave="onLeave">
    <svg class="fx-spark__svg" :width="size.w" :height="size.h" aria-hidden="true">
      <!-- 数据为空时只留一条水平基线 -->
      <line v-if="!geom" :x1="0" :y1="size.h / 2" :x2="size.w" :y2="size.h / 2" class="fx-spark__base" />
      <path v-if="areaPath" :d="areaPath" class="fx-spark__area" :fill-opacity="areaOpacity" />
      <path v-if="linePath" :d="linePath" class="fx-spark__line" :stroke-width="strokeWidth" />
      <!-- 只有一个点时没有折线可画，直接画一个强调色圆点 -->
      <circle v-if="geom && geom.pts.length === 1" :cx="geom.pts[0]!.x" :cy="geom.pts[0]!.y" r="3.5" class="fx-spark__dot" />
      <g class="fx-spark__cursor">
        <line :x1="cur.x" :y1="cur.y" :x2="cur.x" :y2="baseY" class="fx-spark__ref" />
        <circle :cx="cur.x" :cy="cur.y" r="3.5" class="fx-spark__dot" />
      </g>
    </svg>
    <div ref="labelEl" class="fx-spark__label" :style="labelStyle"><span>{{ text }}</span></div>
  </div>
</template>

<style scoped>
.fx-spark {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 40px;
}
.fx-spark__svg { display: block; }
.fx-spark__base { stroke: var(--fx-line, #d9dce1); stroke-width: 2; }
.fx-spark__area { fill: var(--fx-accent, #e5482d); }
.fx-spark__line {
  fill: none;
  stroke: var(--fx-accent, #e5482d);
  stroke-linecap: round;
  stroke-linejoin: round;
}
.fx-spark__ref { stroke: var(--fx-line, #d9dce1); stroke-width: 1; }
.fx-spark__dot {
  fill: var(--fx-accent, #e5482d);
  stroke: var(--fx-surface, #fff);
  stroke-width: 1.5;
}
/* 淡入 120ms、离开 180ms 并向下沉 2px，都靠状态类切换触发 */
.fx-spark__cursor {
  opacity: 0;
  transform: translateY(2px);
  transition: opacity 0.18s ease-out, transform 0.18s ease-out;
  pointer-events: none;
}
.fx-spark.is-hover .fx-spark__cursor { opacity: 1; transform: none; transition-duration: 0.12s; }
.fx-spark__label { position: absolute; left: 0; top: 0; pointer-events: none; }
.fx-spark__label span {
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 6px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font-size: 12px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  opacity: 0;
  transform: translateY(2px);
  transition: opacity 0.18s ease-out, transform 0.18s ease-out;
}
.fx-spark.is-hover .fx-spark__label span { opacity: 1; transform: none; transition-duration: 0.12s; }
.fx-spark.is-narrow .fx-spark__label { display: none; }
@media (prefers-reduced-motion: reduce) {
  .fx-spark__cursor,
  .fx-spark__label span {
    transition: none;
    transform: none;
  }
}
</style>
`;export{e as default};