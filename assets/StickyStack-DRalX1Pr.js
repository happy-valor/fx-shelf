var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 卡片吸顶时距滚动容器顶部的距离，单位 px */
    stickyTop?: number
    /** 下层卡片被上层盖住时的缩小比例，建议 0 到 0.3 */
    shrink?: number
    /** 相邻吸顶卡片顶部错开的距离，单位 px */
    gap?: number
    /** 吸顶、缩小和恢复的过渡时长，单位 ms */
    duration?: number
    /** 最多同时吸顶的卡片数，0 表示不限制 */
    maxStack?: number
  }>(),
  { stickyTop: 24, shrink: 0.12, gap: 16, duration: 360, maxStack: 5 },
)

const root = ref<HTMLDivElement>()
// 入场先按 0ms：mount 时按当前滚动位置直接落位，不播动画，下一帧再放开
const dur = ref(0)

let cards: HTMLElement[] = []
let flowTop: number[] = []
let scroller: HTMLElement | null = null
let mql: MediaQueryList | null = null
let raf = 0

// 只响应最近的可滚动祖先，避免页面滚动和组件内滚动抢同一批卡片
function findScroller(el: HTMLElement): HTMLElement {
  let n = el.parentElement
  while (n) {
    const oy = getComputedStyle(n).overflowY
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n
    n = n.parentElement
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement
}

function apply() {
  if (!scroller) return
  const st = scroller.scrollTop
  const rm = mql?.matches
  // a = 最后一张「顶部已经到达 stickyTop + n*gap」的卡片，即当前最上层
  let a = -1
  for (let i = 0; i < cards.length; i++)
    if (st >= flowTop[i]! - (props.stickyTop + i * props.gap)) a = i
  const faded = props.maxStack > 0 ? a - props.maxStack : -1
  for (let i = 0; i < cards.length; i++) {
    const el = cards[i]!
    const pin = i <= a && i > faded
    el.style.position = pin ? 'sticky' : i <= faded ? 'static' : 'relative'
    el.style.top = pin ? \`\${props.stickyTop + i * props.gap}px\` : ''
    // 序号即层次：后进入的卡片盖住先进入的，还没吸顶的也要压住已吸顶的
    el.style.zIndex = i <= faded ? '' : String(i)
    // maxStack 为 1 时只剩单张吸顶，禁用缩小；减弱动态时不缩小
    const shrunk = pin && i < a && props.maxStack !== 1 && !rm
    el.style.transform = shrunk ? \`scale(\${1 - props.shrink})\` : ''
    el.style.opacity = i <= faded ? '0' : ''
    // 阴影由文字色在底色上调出，越下层越弱
    el.style.boxShadow = pin
      ? \`0 12px 28px color-mix(in srgb, var(--fx-ink, #16181d) \${Math.max(4, 18 - (a - i) * 5)}%, transparent)\`
      : ''
    el.classList.toggle('is-current', i === a)
  }
}

function onScroll() {
  // 滚动高频，逐帧合并；快速滚动时按最终位置落状态，过渡仍按 duration 走
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    apply()
  })
}

onMounted(() => {
  const el = root.value!
  cards = Array.from(el.children) as HTMLElement[]
  if (!cards.length) return
  // 自己挂类名，样式才有所共选择器，也免得要求使用方写死类名
  for (const c of cards) c.classList.add('fx-stack__card')
  scroller = findScroller(el)
  const sTop = scroller.getBoundingClientRect().top
  // 记下每张卡片在滚动流里距容器内容顶部的距离，之后全靠它算吸顶时机
  flowTop = cards.map((c) => c.getBoundingClientRect().top - sTop + scroller!.scrollTop)
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  mql.addEventListener('change', apply)
  scroller.addEventListener('scroll', onScroll, { passive: true })
  apply()
  requestAnimationFrame(() => {
    dur.value = props.duration
  })
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  mql?.removeEventListener('change', apply)
  scroller?.removeEventListener('scroll', onScroll)
  scroller = null
})
<\/script>

<template>
  <div ref="root" class="fx-stack" :style="{ '--fx-stack-dur': \`\${dur}ms\` }">
    <slot />
  </div>
</template>

<style scoped>
.fx-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.fx-stack :deep(.fx-stack__card) {
  position: relative;
  box-sizing: border-box;
  margin: 0;
  border: 1px solid var(--fx-line, #d9dce1);
  border-left: 3px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  transform-origin: 50% 0;
  transition:
    transform var(--fx-stack-dur, 360ms) cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--fx-stack-dur, 360ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-stack :deep(.fx-stack__card.is-current) {
  border-left-color: var(--fx-accent, #e5482d);
}
@media (prefers-reduced-motion: reduce) {
  .fx-stack :deep(.fx-stack__card) {
    transition: none;
  }
}
</style>
`;export{e as default};