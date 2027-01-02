var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

export interface MasonryItem { id: string; category: string; aspect: number; label: string }

const props = withDefaults(
  defineProps<{
    /** 图片块数据，aspect = 宽/高，决定瀑布流里每块的高度 */
    items: MasonryItem[]
    /** 当前选中的分类，「全部」不限分类；点标签时通过 update:active 通知外面改 */
    active?: string
    /** 单列宽度，容器放不下时自动减少列数 */
    columnWidth?: number
    /** 图片块之间的水平和垂直间距 */
    gap?: number
    /** 补位移动时长；收起（×220/360）、出现（×260/360）、出现前的等待按比例缩放 */
    duration?: number
  }>(),
  { active: '全部', columnWidth: 160, gap: 12, duration: 360 },
)
const emit = defineEmits<{ (e: 'update:active', value: string): void }>()

type Cell = { x: number; y: number; w: number; h: number }
type Node = { it: MasonryItem } & Cell

const root = ref<HTMLDivElement>()
const nodes = ref<Node[]>([])
const boxW = ref(0)
const gridW = ref(0)
const gridH = ref(0)
const empty = ref(false)
const cardEls = new Map<string, HTMLElement>()
let frame = 0
const timers: number[] = []
let ro: ResizeObserver

const categories = computed(() => [...new Set(props.items.map((it) => it.category)), '全部'])
const shown = () => props.items.filter((it) => props.active === '全部' || it.category === props.active)
// 挂载后才读；系统开关中途改了，下次点击也能生效
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const setCard = (id: string) => (el: unknown) => {
  if (el) cardEls.set(id, el as HTMLElement)
  else cardEls.delete(id)
}

// 按当前最短列依次落位；aspect 缺失或非法按 1:1，避免布局塌陷
function cells(list: MasonryItem[]) {
  const gap = Math.max(0, props.gap)
  const cw = Math.max(48, props.columnWidth)
  const cols = Math.max(1, Math.floor((boxW.value + gap) / (cw + gap)))
  const colH = new Array<number>(cols).fill(0)
  const map = new Map<string, Cell>()
  for (const it of list) {
    let c = 0
    for (let i = 1; i < cols; i++) if (colH[i] < colH[c]) c = i
    const a = Number.isFinite(it.aspect) && it.aspect > 0 ? it.aspect : 1
    const h = Math.round(cw / a)
    map.set(it.id, { x: c * (cw + gap), y: colH[c], w: cw, h })
    colH[c] += h + gap
  }
  return { map, w: cols * cw + (cols - 1) * gap, h: Math.max(0, Math.max(...colH) - gap) }
}

function stop() {
  cancelAnimationFrame(frame)
  frame = 0
  for (const t of timers) clearTimeout(t)
  timers.length = 0
}
function reset(el: HTMLElement) {
  const s = el.style
  s.transform = s.opacity = s.zIndex = s.borderColor = ''
  s.transitionProperty = s.transitionDuration = s.transitionDelay = s.transitionTimingFunction = ''
}

function trans(el: HTMLElement, prop: string, dur: number, ease: string, delay = 0) {
  const s = el.style
  s.transitionProperty = prop, s.transitionDuration = \`\${dur}ms\`
  s.transitionTimingFunction = ease, s.transitionDelay = \`\${delay}ms\`
}

// 不动画的直接重排：挂载、换列数、减弱动态
function relayout() {
  stop()
  const list = shown()
  const g = cells(list)
  empty.value = list.length === 0
  gridW.value = g.w
  gridH.value = g.h
  nodes.value = list.map((it) => ({ it, ...g.map.get(it.id)! }))
  for (const el of cardEls.values()) reset(el)
}

function animate() {
  stop()
  const list = shown()
  const g = cells(list)
  // First：记下每张卡片此刻的视觉位置；旧动画没播完，起点也是画面上的位置
  const rects = new Map<string, DOMRect>()
  for (const [id, el] of cardEls) rects.set(id, el.getBoundingClientRect())
  const old = new Map(nodes.value.map((n) => [n.it.id, n]))
  const next: Node[] = []
  for (const it of props.items) {
    const cell = g.map.get(it.id) || old.get(it.id)
    if (cell) next.push({ it, ...cell }) // 要收起的卡片留在原位，收起后才从布局移除
  }
  nodes.value = next
  gridW.value = g.w
  gridH.value = g.h
  empty.value = list.length === 0 && next.length === 0

  // 布局补丁后的下一帧：Invert 推回旧位置，再 Last 加上过渡归位
  frame = requestAnimationFrame(() => {
    frame = 0
    const d = Math.max(0, props.duration)
    const shrink = (d * 220) / 360, appear = (d * 260) / 360, wait = (d * 120) / 360
    let end = shrink
    for (const n of next) {
      const el = cardEls.get(n.it.id)
      if (!el) continue
      const s = el.style
      if (!g.map.has(n.it.id)) {
        trans(el, 'transform, opacity', shrink, 'ease-in')
        s.transform = 'scale(0.82)'
        s.opacity = '0'
        continue
      }
      s.transitionProperty = 'none'
      reset(el)
      const from = rects.get(n.it.id)
      if (!from) {
        // 新出现的卡片从新落点中心缩着待命，等旧卡片收起 120ms 后放大淡入
        s.transform = 'scale(0.82)'
        s.opacity = '0'
        continue
      }
      const now = el.getBoundingClientRect()
      const dx = from.left - now.left, dy = from.top - now.top
      if (dx || dy) {
        s.transform = \`translate(\${dx}px, \${dy}px)\`
        // 补位中的卡片盖住旁边的，描强调色让移动轨迹看得清
        s.zIndex = '1'
        s.borderColor = 'var(--fx-accent, #e5482d)'
      }
    }
    void root.value?.offsetHeight
    let i = 0
    for (const n of next) {
      const el = cardEls.get(n.it.id)
      if (!el || !g.map.has(n.it.id)) continue
      const s = el.style
      if (!rects.has(n.it.id)) {
        trans(el, 'transform, opacity', appear, 'ease-out', wait)
        s.transform = ''
        s.opacity = ''
        end = Math.max(end, wait + appear)
      } else if (s.transform) {
        // 按新顺序每张错峰 18ms，总错峰封顶 120ms，卡片多也不拖沓
        const delay = Math.min(i * 18, 120)
        trans(el, 'transform', d, 'cubic-bezier(0.2, 0.8, 0.2, 1)', delay)
        s.transform = 'translate(0px, 0px)'
        end = Math.max(end, delay + d)
      }
      i++
    }
    timers.push(window.setTimeout(() => {
      for (const el of cardEls.values()) reset(el)
      nodes.value = nodes.value.filter((n) => g.map.has(n.it.id))
      if (!list.length) empty.value = true
    }, end + 80))
  })
}

watch(() => props.active, () => (reduced() || !boxW.value ? relayout() : animate()))
watch(() => [props.items, props.columnWidth, props.gap, boxW.value], relayout)

onMounted(() => {
  // 先同步量一次，ResizeObserver 首次回调前不会先用 1 列布局闪一下
  boxW.value = root.value!.clientWidth
  ro = new ResizeObserver((e) => (boxW.value = e[0]!.contentRect.width))
  ro.observe(root.value!)
  relayout()
})
onBeforeUnmount(() => (stop(), ro.disconnect()))
<\/script>

<template>
  <div ref="root" class="fx-masonry">
    <!-- 标签在组件内部，data-fx-target 打在这里：打组件根上会落到卡片中间，点了没反应 -->
    <div class="fx-masonry__chips" role="group" aria-label="按分类筛选">
      <button v-for="cat in categories" :key="cat" type="button" data-fx-target class="fx-masonry__chip"
        :class="{ 'is-on': active === cat }" :aria-pressed="active === cat"
        @click="active !== cat && emit('update:active', cat)">{{ cat }}</button>
    </div>
    <div class="fx-masonry__grid" :style="{ width: gridW + 'px', height: gridH + 'px' }">
      <figure v-for="n in nodes" :key="n.it.id" :ref="setCard(n.it.id)" class="fx-masonry__card"
        :style="{ left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px' }">
        <svg class="fx-masonry__thumb" viewBox="0 0 24 16" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <circle cx="7" cy="4.6" r="2.1" />
          <path d="M0 16 7.5 7.5l4.5 5 3-3.5L24 16z" />
        </svg>
        <figcaption class="fx-masonry__label">{{ n.it.label }}</figcaption>
      </figure>
      <p v-if="empty" class="fx-masonry__empty">这个分类还没有素材</p>
    </div>
  </div>
</template>

<style scoped>
.fx-masonry { max-width: 100%; color: var(--fx-ink, #16181d); }
.fx-masonry__chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.fx-masonry__chip {
  padding: 5px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition-property: color, border-color, background-color;
  transition-duration: 0.18s;
}
.fx-masonry__chip:hover { border-color: color-mix(in srgb, var(--fx-ink, #16181d) 40%, transparent); }
.fx-masonry__chip.is-on {
  border-color: var(--fx-accent, #e5482d);
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, transparent);
  color: var(--fx-accent, #e5482d);
}
.fx-masonry__chip:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-masonry__grid { position: relative; margin: 10px auto 0; }
.fx-masonry__card {
  position: absolute;
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  /* 移动时要盖住旁边的卡片，底色必须不透明 */
  background: var(--fx-surface, #fff);
}
.fx-masonry__thumb { position: absolute; top: 8px; left: 8px; width: calc(100% - 16px); height: calc(100% - 32px); fill: currentColor; color: color-mix(in srgb, var(--fx-ink, #16181d) 18%, transparent); }
.fx-masonry__label {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 5px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 11px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent);
}
.fx-masonry__empty { position: absolute; left: 0; right: 0; top: 24px; margin: 0; text-align: center; font-size: 12px; color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent); }
@media (prefers-reduced-motion: reduce) {
  .fx-masonry__card { transition: none !important; }
  .fx-masonry__chip { transition: none; }
}
</style>
`;export{e as default};