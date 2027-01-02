var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 单张卡片宽度，支持 px、rem、% */
    cardWidth?: string
    /** 卡片之间的横向间距，需足够避免放大后重叠 */
    cardGap?: string
    /** 居中卡片的放大倍数 */
    activeScale?: number
    /** 卡片缩放过渡时长，单位毫秒 */
    transitionDuration?: number
  }>(),
  { cardWidth: '280px', cardGap: '24px', activeScale: 1.12, transitionDuration: 360 },
)

const list = ref<HTMLDivElement>()
let cards: HTMLElement[] = []
let frame = 0
let settle = 0
let ro: ResizeObserver | undefined
let reduce: MediaQueryList | undefined
let supportsScrollEnd = false

function cardCenter(c: HTMLElement) {
  return c.offsetLeft + c.offsetWidth / 2
}

function nearestIndex() {
  const el = list.value!
  const mid = el.scrollLeft + el.clientWidth / 2
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < cards.length; i++) {
    const d = Math.abs(cardCenter(cards[i]!) - mid)
    if (d < bestDist) {
      best = i
      bestDist = d
    }
  }
  return best
}

function applyActive() {
  if (!cards.length) return
  const i = nearestIndex()
  cards.forEach((c, j) => c.classList.toggle('fx-snap__card--active', j === i))
}

function centerOf(index: number) {
  return cardCenter(cards[index]!) - list.value!.clientWidth / 2
}

function snapNearest() {
  const el = list.value
  if (!el || cards.length < 2) return
  // 停在两个吸附点之间时补一段，保证最后放大的是完整居中的那张
  const target = centerOf(nearestIndex())
  if (Math.abs(target - el.scrollLeft) > 1) el.scrollTo({ left: target, behavior: 'smooth' })
}

function onScroll() {
  // 滚动事件比帧密，一帧里只量一次距离
  if (!frame) {
    frame = requestAnimationFrame(() => {
      frame = 0
      applyActive()
    })
  }
  if (!supportsScrollEnd) {
    clearTimeout(settle)
    settle = setTimeout(snapNearest, 120)
  }
}

function onSettle() {
  snapNearest()
  applyActive()
}

function onWheel(e: WheelEvent) {
  const el = list.value
  if (!el || cards.length < 2 || e.deltaX || !e.deltaY) return
  // 鼠标滚轮默认只滚竖直方向，不转成横向就没法用滚轮翻卡片
  el.scrollLeft += e.deltaY
  e.preventDefault()
}

function onFocusIn(e: FocusEvent) {
  const el = list.value
  if (!el || cards.length < 2) return
  const t = e.target as HTMLElement
  const i = cards.findIndex((c) => c === t || c.contains(t))
  if (i < 0) return
  el.scrollTo({ left: centerOf(i), behavior: reduce?.matches ? 'auto' : 'smooth' })
  applyActive()
}

function measure() {
  const el = list.value
  if (!el || !cards.length) return
  const first = cards[0]!.getBoundingClientRect()
  const cardW = first.width || 1
  const cardH = first.height || 1
  // 左右内边距 =（容器宽 - 卡片宽）/2，首尾卡片才能也停在正中
  el.style.paddingLeft = el.style.paddingRight = \`\${Math.max(0, (el.clientWidth - cardW) / 2)}px\`
  const padY = parseFloat(getComputedStyle(el).paddingTop) || 0
  // 放大后不能被容器左右或上下裁掉；减弱动态时不缩放，只靠描边阴影区分
  const cap = reduce?.matches ? 1 : Math.min(el.clientWidth / cardW, 1 + (padY * 2) / cardH)
  el.style.setProperty('--fx-snap-scale', String(Math.min(props.activeScale, Math.max(1, cap))))
  el.style.setProperty('--fx-snap-dur', \`\${reduce?.matches ? 0 : props.transitionDuration}ms\`)
}

onMounted(() => {
  const el = list.value
  if (!el) return
  cards = [...el.children] as HTMLElement[]
  if (!cards.length) return
  for (const c of cards) c.classList.add('fx-snap__card')
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  supportsScrollEnd = 'onscrollend' in el
  el.addEventListener('scroll', onScroll)
  if (supportsScrollEnd) el.addEventListener('scrollend', onSettle)
  el.addEventListener('focusin', onFocusIn)
  el.addEventListener('wheel', onWheel, { passive: false })
  reduce.addEventListener('change', measure)
  ro = new ResizeObserver(() => {
    measure()
    applyActive()
  })
  ro.observe(el)
  measure()
  if (cards.length === 1) cards[0]!.classList.add('fx-snap__card--active')
  else applyActive()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  clearTimeout(settle)
  ro?.disconnect()
  reduce?.removeEventListener('change', measure)
  const el = list.value
  if (el) {
    el.removeEventListener('scroll', onScroll)
    el.removeEventListener('scrollend', onSettle)
    el.removeEventListener('focusin', onFocusIn)
    el.removeEventListener('wheel', onWheel)
  }
})
<\/script>

<template>
  <!-- 根节点就是横向滚动区，data-fx-target 直接写在组件标签上即可 -->
  <div ref="list" class="fx-snap__list" :style="{ gap: cardGap, '--fx-snap-w': cardWidth }">
    <slot />
  </div>
</template>

<style scoped>
.fx-snap__list {
  position: relative;
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  /* 上下留出放大后多出来的一截和阴影的余量，避免阴影在容器边缘被切出硬边 */
  padding-block: 24px;
  scrollbar-width: none;
  /* 两侧渐隐，卡片在容器边缘被裁时看起来是刻意的收尾而不是布局破了 */
  mask-image: linear-gradient(90deg, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%);
}
.fx-snap__list::-webkit-scrollbar {
  display: none;
}
.fx-snap__list :deep(.fx-snap__card) {
  flex: 0 0 auto;
  width: var(--fx-snap-w);
  scroll-snap-align: center;
  transform: scale(1);
  transform-origin: center;
  transition-property: transform, box-shadow;
  transition-duration: var(--fx-snap-dur, 360ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-snap__list :deep(.fx-snap__card--active) {
  z-index: 1;
  transform: scale(var(--fx-snap-scale, 1.12));
  /* 深色主题里黑色投影看不出来，再加一圈淡淡的文字色描边标出选中 */
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--fx-ink, #16181d) 24%, transparent), 0 6px 18px rgb(0 0 0 / 0.18);
}
@media (prefers-reduced-motion: reduce) {
  .fx-snap__list :deep(.fx-snap__card) {
    transition-duration: 0ms;
  }
}
</style>
`;export{e as default};