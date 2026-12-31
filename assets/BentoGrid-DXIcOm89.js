var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 每行最大宽度份数；卡片用 --span 占几份，超过后换行 */
    columns?: number
    /** 同行卡片之间的间距 */
    gap?: string
    /** 悬停卡片相对基础宽度的放大倍数 */
    expand?: number
    /** 宽度变化时长，单位毫秒 */
    duration?: number
    /** 宽度过渡曲线 */
    easing?: string
  }>(),
  { columns: 4, gap: '12px', expand: 1.6, duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
)

const root = ref<HTMLDivElement>()

// 同行其余卡片让开时保留的最小宽度，再窄文字就没法读了
const MIN_WIDTH = 84

let cards: HTMLElement[] = []
let spans: number[] = []
let rows: number[][] = []
let baseW: number[] = []
let active = -1
let activeBy: 'pointer' | 'focus' | null = null
let reduced = false
let canHover = false
let observer: ResizeObserver | null = null

function gapPx() {
  const n = parseFloat(props.gap)
  return Number.isFinite(n) ? n : 12
}

function rowOf(i: number) {
  return rows.find((r) => r.indexOf(i) !== -1) ?? []
}

// 每行都铺满容器：宽度 = (容器 - 同行间距) × 该卡份数 / 同行份数总和
function measure() {
  const w = root.value!.clientWidth
  for (const row of rows) {
    const avail = w - (row.length - 1) * gapPx()
    const sum = row.reduce((s, i) => s + spans[i]!, 0)
    for (const i of row) baseW[i] = (avail * spans[i]!) / sum
  }
}

function paint(row: number[]) {
  const avail = root.value!.clientWidth - (row.length - 1) * gapPx()
  let wide = -1
  // 同行只有一张时没有可让开的邻居，不放大
  if (active >= 0 && !reduced && row.length > 1 && row.indexOf(active) !== -1) {
    // 放大上限 = 其余卡片各留可读宽度后剩下的；留不出更宽的余量就退回静态网格
    wide = Math.min(baseW[active]! * props.expand, avail - (row.length - 1) * MIN_WIDTH)
    if (wide <= baseW[active]!) wide = -1
  }
  if (wide < 0) {
    for (const i of row) {
      cards[i]!.style.width = \`\${baseW[i]!}px\`
      cards[i]!.style.borderColor = ''
    }
    return
  }
  const rest = avail - wide
  const restSum = row.reduce((s, i) => (i === active ? s : s + baseW[i]!), 0)
  for (const i of row) {
    cards[i]!.style.width = \`\${i === active ? wide : (rest * baseW[i]!) / restSum}px\`
    cards[i]!.style.borderColor = i === active ? 'var(--fx-accent, #e5482d)' : ''
  }
}

function setActive(i: number, by: 'pointer' | 'focus') {
  if (reduced || i === active) return
  const prev = rowOf(active)
  active = i
  activeBy = by
  const next = rowOf(i)
  // 悬停切换时两张卡同时起步，不等同一张完全恢复
  if (prev.length && prev !== next) paint(prev)
  paint(next)
}

function clearActive() {
  if (active < 0) return
  const row = rowOf(active)
  active = -1
  activeBy = null
  paint(row)
}

function cardIndex(e: Event) {
  let el = e.target as HTMLElement | null
  while (el && el.parentElement !== root.value) el = el.parentElement
  return el ? cards.indexOf(el) : -1
}

function onPointerOver(e: PointerEvent) {
  const i = cardIndex(e)
  if (i < 0) {
    if (activeBy === 'pointer') clearActive()
    return
  }
  // 触屏等无悬停设备保持静态网格
  if (canHover) setActive(i, 'pointer')
}

function onPointerLeave() {
  if (activeBy === 'pointer') clearActive()
}

// 键盘 focus 复用同一套宽度逻辑，但不作为主要触发
function onFocusIn(e: FocusEvent) {
  const i = cardIndex(e)
  if (i >= 0) setActive(i, 'focus')
}

function onFocusOut() {
  if (activeBy === 'focus') clearActive()
}

onMounted(() => {
  const el = root.value!
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  canHover = window.matchMedia('(hover: hover)').matches
  cards = Array.from(el.children).filter((c): c is HTMLElement => c instanceof HTMLElement)
  const cols = Math.max(1, Math.round(props.columns))
  // --span 超过 columns 的卡片按 columns 处理，独占一行
  spans = cards.map((c) => Math.min(cols, Math.max(1, parseInt(getComputedStyle(c).getPropertyValue('--span'), 10) || 1)))
  rows = []
  let row: number[] = []
  let sum = 0
  spans.forEach((s, i) => {
    if (row.length && sum + s > cols) {
      rows.push(row)
      row = []
      sum = 0
    }
    row.push(i)
    sum += s
  })
  if (row.length) rows.push(row)
  baseW = new Array(cards.length).fill(0)
  if (!reduced)
    for (const c of cards) {
      c.style.boxSizing = 'border-box'
      // 宽度在变、高度不能跟着跳：文字过长时省略而不是换行
      c.style.overflow = 'hidden'
      c.style.whiteSpace = 'nowrap'
      c.style.textOverflow = 'ellipsis'
      // 同行总宽恒定，同一时长曲线过渡，中途也不会触发换行
      c.style.transitionProperty = 'width, border-color'
      c.style.transitionDuration = \`\${props.duration}ms\`
      c.style.transitionTimingFunction = props.easing
    }
  measure()
  for (const r of rows) paint(r)
  observer = new ResizeObserver(() => {
    measure()
    for (const r of rows) paint(r)
  })
  observer.observe(el)
})

onBeforeUnmount(() => observer?.disconnect())
<\/script>

<template>
  <div
    ref="root"
    class="fx-bento"
    :style="{ gap }"
    @pointerover="onPointerOver"
    @pointerleave="onPointerLeave"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <!-- 卡片由使用方传入，每张用 --span 声明占几份 -->
    <slot />
  </div>
</template>

<style scoped>
.fx-bento {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  max-width: 100%;
}
</style>
`;export{e as default};