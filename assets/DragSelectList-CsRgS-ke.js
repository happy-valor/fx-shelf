var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

type RowItem = { id: string; subject: string; time: string }

const props = withDefaults(
  defineProps<{
    /** 列表行数据，id 用来在窗口缩放后记住选中行 */
    items: RowItem[]
    /** 开始显示选框的最小拖动距离，单位 px */
    threshold?: number
    /** 行进入或离开选框时的高亮过渡时长，单位 ms */
    highlightDuration?: number
    /** 松手后选框淡出的时长，单位 ms */
    fadeDuration?: number
    /** 只把行中心落入选框的行算作选中，避免擦边误选 */
    snapToRows?: boolean
  }>(),
  { threshold: 4, highlightDuration: 120, fadeDuration: 180, snapToRows: true },
)

const wrap = ref<HTMLElement>()
const list = ref<HTMLElement>()
const box = ref<{ x: number; y: number; w: number; h: number } | null>(null)
const hot = ref<string[]>([])
const selected = ref<string[]>([])
const fading = ref(false)
const clearing = ref(false)
const activeIdx = ref(-1)

// 指针事件只记最新位置，绘制统一放到下一帧，避免连续重排
let startX = 0, startY = 0, curX = 0, curY = 0
let pid = -1, dir = 0, dragEnd = 0
let dragging = false, showing = false
let frame = 0, scrollFrame = 0, fadeTimer = 0, clearTimer = 0, lastTs = 0
const downIds = new Set<number>()

function interactive(e: PointerEvent) {
  return !!(e.target as HTMLElement).closest('button, a, input, textarea, select, [role="button"]')
}

function onDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  downIds.add(e.pointerId)
  // 第二根手指落下：让位给正常滚动，放弃框选
  if (downIds.size > 1) { abort(); return }
  if (interactive(e)) return
  dragging = true, showing = false, pid = e.pointerId
  startX = curX = e.clientX
  startY = curY = e.clientY
  list.value?.setPointerCapture(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!dragging || e.pointerId !== pid) return
  curX = e.clientX
  curY = e.clientY
  if (!showing && Math.hypot(curX - startX, curY - startY) < props.threshold) return
  showing = true
  if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint() })
}

function paint() {
  const w = wrap.value, l = list.value
  if (!w || !l) return
  const wr = w.getBoundingClientRect()
  const x1 = Math.min(startX, curX) - wr.left, x2 = Math.max(startX, curX) - wr.left
  const y1 = Math.min(startY, curY) - wr.top, y2 = Math.max(startY, curY) - wr.top
  box.value = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
  fading.value = false
  const ids: string[] = []
  for (const el of l.querySelectorAll<HTMLElement>('[data-row-id]')) {
    const r = el.getBoundingClientRect()
    const rl = r.left - wr.left, rr = r.right - wr.left, rt = r.top - wr.top, rb = r.bottom - wr.top
    const hit = props.snapToRows
      ? (rl + rr) / 2 >= x1 && (rl + rr) / 2 <= x2 && (rt + rb) / 2 >= y1 && (rt + rb) / 2 <= y2
      : rl <= x2 && rr >= x1 && rt <= y2 && rb >= y1
    if (hit) ids.push(el.dataset.rowId!)
  }
  if (ids.join() !== hot.value.join()) hot.value = ids
  edgeScroll()
}

/** 指针贴到容器上下边缘 24px 内时按 120px/s 滚动，行相交按滚动后的位置重算 */
function edgeScroll() {
  const l = list.value
  if (!l || matchMedia('(prefers-reduced-motion: reduce)').matches) { dir = 0; return }
  const lr = l.getBoundingClientRect()
  dir = curY <= lr.top + 24 ? -1 : curY >= lr.bottom - 24 ? 1 : 0
  if (!dir || scrollFrame) return
  lastTs = performance.now()
  scrollFrame = requestAnimationFrame(step)
}

function step(ts: number) {
  const l = list.value
  if (!dir || !l) { scrollFrame = 0; return }
  l.scrollTop += (dir * 120 * (ts - lastTs)) / 1000
  lastTs = ts
  paint()
  scrollFrame = requestAnimationFrame(step)
}

function onUp(e: PointerEvent) {
  downIds.delete(e.pointerId)
  if (!dragging || e.pointerId !== pid) return
  dragging = false, pid = -1, dir = 0
  if (scrollFrame) { cancelAnimationFrame(scrollFrame); scrollFrame = 0 }
  if (!showing) return
  dragEnd = performance.now()
  if (hot.value.length) {
    clearing.value = false
    selected.value = [...hot.value]
  }
  hot.value = []
  fading.value = true
  fadeTimer = window.setTimeout(() => { box.value = null; fading.value = false }, props.fadeDuration)
}

function abort() {
  dragging = false, showing = false, pid = -1, dir = 0
  if (scrollFrame) { cancelAnimationFrame(scrollFrame); scrollFrame = 0 }
  box.value = null
  hot.value = []
}

function clearSelected() {
  if (!selected.value.length) return
  // 取消选中固定 160ms，比框选高亮慢一点，看得出是整批退回
  clearing.value = true
  selected.value = []
  window.clearTimeout(clearTimer)
  clearTimer = window.setTimeout(() => (clearing.value = false), 200)
}

function onDocClick(e: MouseEvent) {
  // 拖动松手后浏览器还会补一个 click，按时间差忽略，别把刚选中的清掉
  if (performance.now() - dragEnd < 300) return
  const t = e.target as HTMLElement
  // 点行内留给行自己的交互，只有空白处和列表外才取消选中
  if (wrap.value?.contains(t) && t.closest('.fx-dsl__row')) return
  clearSelected()
}

function onKey(e: KeyboardEvent) {
  const n = props.items.length
  if (!n) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    activeIdx.value = e.key === 'ArrowDown'
      ? Math.min(n - 1, activeIdx.value + 1)
      : Math.max(0, (activeIdx.value < 0 ? n : activeIdx.value) - 1)
    e.preventDefault()
    const id = props.items[activeIdx.value]!.id
    if (!e.shiftKey) clearSelected()
    if (!selected.value.includes(id)) selected.value = [...selected.value, id]
  } else if (e.key === 'Escape') {
    activeIdx.value = -1
    clearSelected()
  }
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  // 缩放后行位置全变，选框留着会错位，只保留已选中的行 id
  window.addEventListener('resize', abort)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  window.removeEventListener('resize', abort)
  cancelAnimationFrame(frame)
  cancelAnimationFrame(scrollFrame)
  window.clearTimeout(fadeTimer)
  window.clearTimeout(clearTimer)
})
<\/script>

<template>
  <div ref="wrap" class="fx-dsl" :style="{ '--fx-dsl-fade': \`\${fadeDuration}ms\` }">
    <header class="fx-dsl__head"><slot name="title">收件箱</slot></header>
    <div
      ref="list"
      class="fx-dsl__list"
      role="listbox"
      aria-multiselectable="true"
      aria-label="邮件列表"
      tabindex="0"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @keydown="onKey"
    >
      <div
        v-for="(item, i) in items"
        :key="item.id"
        :data-row-id="item.id"
        class="fx-dsl__row"
        :class="{ 'is-on': selected.includes(item.id), 'is-hot': hot.includes(item.id) }"
        role="option"
        :aria-selected="selected.includes(item.id)"
        :aria-current="activeIdx === i"
        :style="{ transitionDuration: \`\${clearing ? 160 : highlightDuration}ms\` }"
      >
        <span class="fx-dsl__dot" aria-hidden="true" />
        <span class="fx-dsl__subject">{{ item.subject }}</span>
        <span class="fx-dsl__time">{{ item.time }}</span>
      </div>
    </div>
    <div
      v-if="box"
      class="fx-dsl__box"
      :class="{ 'is-fading': fading }"
      :style="{ left: \`\${box.x}px\`, top: \`\${box.y}px\`, width: \`\${box.w}px\`, height: \`\${box.h}px\` }"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped>
.fx-dsl { position: relative; width: min(420px, 100%); border: 1px solid var(--fx-line, #d9dce1); border-radius: 10px; overflow: hidden; color: var(--fx-ink, #16181d); }
.fx-dsl__head { padding: 10px 14px; font-size: 13px; font-weight: 600; border-bottom: 1px solid var(--fx-line, #d9dce1); color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent); }
.fx-dsl__list { height: 240px; overflow-y: auto; outline: none; touch-action: pan-y; background: var(--fx-surface, #fff); /* 框选就是这里的“选中”，别让浏览器原生划词蓝色叠上来 */ user-select: none; }
.fx-dsl__list:focus-visible { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--fx-accent, #e5482d) 70%, var(--fx-surface, #fff)); }
.fx-dsl__row {
  display: flex; align-items: center; gap: 10px; height: 40px; padding: 0 14px;
  background: var(--fx-surface, #fff); border-bottom: 1px solid var(--fx-line, #d9dce1);
  transition-property: background-color; transition-timing-function: ease-out;
}
.fx-dsl__row:last-child { border-bottom: 0; }
/* 键盘方向键的当前行标记，不用颜色单独表达 */
.fx-dsl__row[aria-current='true'] { box-shadow: inset 2px 0 0 var(--fx-accent, #e5482d); }
.fx-dsl__row.is-on, .fx-dsl__row.is-hot { background: color-mix(in srgb, var(--fx-accent, #e5482d) 16%, var(--fx-surface, #fff)); }
.fx-dsl__dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--fx-line, #d9dce1); transition-property: background-color; transition-timing-function: ease-out; }
.fx-dsl__row.is-on .fx-dsl__dot, .fx-dsl__row.is-hot .fx-dsl__dot { background: var(--fx-accent, #e5482d); }
.fx-dsl__subject { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; }
.fx-dsl__time { flex: none; font-size: 12px; font-variant-numeric: tabular-nums; color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent); }
.fx-dsl__box { position: absolute; pointer-events: none; border: 1px solid var(--fx-line, #d9dce1); background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, transparent); }
.fx-dsl__box.is-fading { opacity: 0; transition-property: opacity; transition-duration: var(--fx-dsl-fade, 180ms); transition-timing-function: ease-in; }
@media (prefers-reduced-motion: reduce) {
  .fx-dsl__row, .fx-dsl__dot, .fx-dsl__box { transition: none; }
}
</style>
`;export{e as default};