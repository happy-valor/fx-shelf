var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 列表行文字内容，按数组顺序显示 */
    items?: string[]
    /** 每行高度，单位 px */
    itemHeight?: number
    /** 行与行之间的间距，单位 px */
    gap?: number
    /** 让位和落位动画时长，单位 ms */
    duration?: number
    /** 拖拽行浮起时的缩放比例 */
    liftScale?: number
  }>(),
  { items: () => ['整理需求', '确认方案', '安排评审'], itemHeight: 48, gap: 8, duration: 180, liftScale: 1.02 },
)

// DOM 顺序始终不动，行只靠 transform 挪位：这样让位、落位、键盘换位都能在
// 元素当前位置上继续播过渡，不会因为节点重排而瞬间跳到位
type Row = { id: number; text: string; order: number }
let seq = 0
const rows = ref<Row[]>([])
function rebuild(list: string[]) {
  rows.value = list.map((text, i) => ({ id: ++seq, text, order: i }))
}
rebuild(props.items)
watch(() => props.items, rebuild)

const root = ref<HTMLDivElement>()
const els = new Map<number, HTMLElement>()
function setRef(id: number, el: unknown) {
  if (el) els.set(id, el as HTMLElement)
  else els.delete(id)
}

const dragging = ref(false)
const dragId = ref(0)
const dragTop = ref(0)
let grabOffset = 0 // 抓点在行顶边下方多少，拖动时保持不脱手
let fromIndex = 0 // 被拖行原来的位次
let slot = 0 // 占位槽索引
let listTop = 0
let startX = 0
let startY = 0
let pointerY = 0
let armedId = 0 // 已按下、还没越过 4px 阈值的行

const reduced = ref(false)
let motionQuery: MediaQueryList | undefined
function onMotionChange(e: MediaQueryListEvent) {
  reduced.value = e.matches
}
onMounted(() => {
  motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
})

function step() {
  return props.itemHeight + props.gap
}

function sorted() {
  return [...rows.value].sort((a, b) => a.order - b.order)
}

function displayIndex(row: Row) {
  if (!dragging.value || row.id === dragId.value) return row.order
  const s = row.order > fromIndex ? row.order - 1 : row.order // 填上被拖行留下的空
  return s >= slot ? s + 1 : s // 越过占位槽的行往下让位
}

function onDown(e: PointerEvent, row: Row) {
  if (dragging.value || armedId || rows.value.length < 2 || e.button !== 0) return
  listTop = root.value!.getBoundingClientRect().top
  grabOffset = e.clientY - (listTop + row.order * step())
  startX = e.clientX
  startY = e.clientY
  pointerY = e.clientY
  armedId = row.id
  fromIndex = row.order
  dragTop.value = row.order * step() // 先对齐原位，免得第一帧跳到列表顶
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!armedId && !dragging.value) return
  pointerY = e.clientY
  if (armedId && Math.hypot(e.clientX - startX, e.clientY - startY) <= 4) return // 4px 内算普通点击
  if (armedId) {
    dragging.value = true
    dragId.value = armedId
    armedId = 0
  }
  if (!rafId)
    rafId = requestAnimationFrame(() => {
      // 指针事件高频，攒到下一帧一起算；拖出边界时占位槽停在首末行
      rafId = 0
      const top = pointerY - listTop - grabOffset
      dragTop.value = top
      slot = Math.min(rows.value.length - 1, Math.max(0, Math.round(top / step())))
    })
}
let rafId = 0

function commitDrop() {
  const dragged = rows.value.find((r) => r.id === dragId.value)!
  const rest = sorted().filter((r) => r.id !== dragged.id)
  rest.splice(slot, 0, dragged)
  rest.forEach((r, i) => (r.order = i)) // 落位到新顺序
}

function onUp() {
  if (dragging.value) commitDrop()
  dragging.value = false
  armedId = 0
  dragId.value = 0 // 同一次渲染里摘掉浮起类：过渡恢复，被拖行从指针处动画落回
}

function onKey(e: KeyboardEvent, index: number) {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
  e.preventDefault() // 不让方向键滚页面
  if (rows.value.length < 2 || dragging.value) return
  const to = e.key === 'ArrowUp' ? index - 1 : index + 1
  const list = sorted()
  if (to < 0 || to >= list.length) return
  ;[list[index]!.order, list[to]!.order] = [list[to]!.order, list[index]!.order]
  els.get(list[to]!.id)?.focus({ preventScroll: true }) // 焦点跟随当前行
}

function rowStyle(row: Row) {
  if (row.id === dragId.value)
    return {
      transform: \`translateY(\${dragTop.value}px)\${reduced.value ? '' : \` scale(\${props.liftScale})\`}\`,
      zIndex: 2,
    }
  return { transform: \`translateY(\${displayIndex(row) * step()}px)\` }
}

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  motionQuery?.removeEventListener('change', onMotionChange)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-dr"
    :style="{ height: \`\${Math.max(0, rows.length * itemHeight + (rows.length - 1) * gap)}px\`, '--fx-dr-dur': \`\${duration}ms\` }"
  >
    <button
      v-for="(row, i) in rows"
      :key="row.id"
      :ref="(el) => setRef(row.id, el)"
      type="button"
      class="fx-dr__row"
      :class="{ 'fx-dr__row--lift': row.id === dragId && !reduced }"
      :style="[{ height: \`\${itemHeight}px\` }, rowStyle(row)]"
      :aria-label="\`第 \${row.order + 1} 项，按上下方向键调整顺序\`"
      @pointerdown="onDown($event, row)"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @keydown="onKey($event, i)"
    >
      <span class="fx-dr__handle" aria-hidden="true"></span>
      <span class="fx-dr__text">{{ row.text }}</span>
    </button>
  </div>
</template>

<style scoped>
.fx-dr {
  position: relative;
  width: 100%; /* 行全是绝对定位，不撑宽度，根节点得自己占住 */
  max-width: 100%;
}
.fx-dr__row {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  padding: 0 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  text-align: left;
  cursor: grab;
  touch-action: none; /* 按住行时优先拖动，不与页面滚动抢 */
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.06);
  transition: transform var(--fx-dr-dur, 180ms) cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.15s ease;
}
.fx-dr__row:active {
  cursor: grabbing;
}
.fx-dr__row:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
/* 浮起行由指针直接驱动，不能带 transform 过渡，否则跟不上手 */
.fx-dr__row--lift {
  transition: box-shadow 0.15s ease;
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.18);
}
.fx-dr__handle {
  flex: none;
  width: 8px;
  height: 16px;
  background-image: radial-gradient(circle, color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent) 1.4px, transparent 1.5px);
  background-size: 4px 4px;
  background-repeat: repeat-y;
}
.fx-dr__text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
@media (prefers-reduced-motion: reduce) {
  .fx-dr__row {
    transition: none;
  }
}
</style>
`;export{e as default};