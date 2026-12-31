var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 初始导航条高度，单位 px */
    expandedHeight?: number
    /** 下滚后紧凑导航条高度，单位 px */
    compactHeight?: number
    /** 向下滚动多少像素后开始收窄 */
    threshold?: number
    /** 收窄和恢复的过渡时长，单位 ms */
    transitionDuration?: number
  }>(),
  { expandedHeight: 64, compactHeight: 44, threshold: 32, transitionDuration: 280 },
)

const root = ref<HTMLElement>()
const compact = ref(false)
// 减弱动态时把时长压成 0：状态照常切换，只是不做过渡
const reduced = ref(false)

let scroller: HTMLElement | null = null
let raf = 0
let mql: MediaQueryList | null = null

const vars = computed(() => ({
  '--fxns-exp': \`\${props.expandedHeight}px\`,
  '--fxns-cmp': \`\${props.compactHeight}px\`,
  '--fxns-dur': \`\${reduced.value ? 0 : props.transitionDuration}ms\`,
}))

// 找最近的可滚动祖先；找不到就跟着页面滚动走
function findScroller(el: HTMLElement): HTMLElement | null {
  let n = el.parentElement
  while (n) {
    const oy = getComputedStyle(n).overflowY
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n
    n = n.parentElement
  }
  return null
}

function update() {
  const top = scroller ? scroller.scrollTop : window.scrollY
  // 12px 滞后：进入用 threshold，退出要低于 threshold - 12，阈值附近不来回跳
  if (compact.value) compact.value = top >= props.threshold - 12
  else compact.value = top >= props.threshold
}

function onScroll() {
  // 滚动高频，逐帧合并；快速来回滚动时只切最新状态，CSS 从当前计算值继续过渡，不排队
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    update()
  })
}

function onMotionChange() {
  reduced.value = mql?.matches ?? false
}

onMounted(() => {
  const el = root.value!
  // 导航条用 sticky 留在滚动流里：它自己就是占位块，高度过渡时下方内容同步平移，不会被遮挡
  scroller = findScroller(el)
  ;(scroller ?? window).addEventListener('scroll', onScroll, { passive: true })
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mql.matches
  mql.addEventListener('change', onMotionChange)
  update()
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  mql?.removeEventListener('change', onMotionChange)
  ;(scroller ?? window).removeEventListener('scroll', onScroll)
  scroller = null
})
<\/script>

<template>
  <nav ref="root" class="fx-navshrink" :class="{ 'is-compact': compact }" :style="vars">
    <span class="fx-navshrink__brand"><slot name="brand" /></span>
    <div class="fx-navshrink__links"><slot /></div>
  </nav>
</template>

<style scoped>
.fx-navshrink {
  --fxns-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 12px;
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  height: var(--fxns-exp, 64px);
  padding: 16px 24px;
  /* 高度变化过程中裁掉多出的内边距，文字靠 flex 始终垂直居中 */
  overflow: hidden;
  background: var(--fx-surface, #fff);
  border-bottom: 1px solid var(--fx-line, #d9dce1);
  transition:
    height var(--fxns-dur, 280ms) var(--fxns-ease),
    padding var(--fxns-dur, 280ms) var(--fxns-ease);
}
.fx-navshrink.is-compact {
  height: var(--fxns-cmp, 44px);
  padding: 8px 16px;
}
.fx-navshrink__brand {
  flex: none;
  font-size: 20px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
  transition: font-size var(--fxns-dur, 280ms) var(--fxns-ease);
}
.fx-navshrink.is-compact .fx-navshrink__brand {
  font-size: 15px;
}
.fx-navshrink__links {
  display: flex;
  align-items: center;
  gap: 24px;
  min-width: 0;
  /* 窄屏下链接不换行，在导航条内部横向滚动 */
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
  transition: gap var(--fxns-dur, 280ms) var(--fxns-ease);
}
.fx-navshrink__links::-webkit-scrollbar {
  display: none;
}
.fx-navshrink.is-compact .fx-navshrink__links {
  gap: 12px;
}
.fx-navshrink__links :deep(a) {
  flex: none;
  font-size: 15px;
  line-height: 1.2;
  padding: 10px 16px;
  border-radius: 8px;
  color: var(--fx-ink, #16181d);
  text-decoration: none;
  transition:
    font-size var(--fxns-dur, 280ms) var(--fxns-ease),
    padding var(--fxns-dur, 280ms) var(--fxns-ease),
    background-color var(--fxns-dur, 280ms) var(--fxns-ease);
}
.fx-navshrink.is-compact .fx-navshrink__links :deep(a) {
  font-size: 13px;
  padding: 6px 12px;
}
.fx-navshrink__links :deep(a:hover) {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 7%, transparent);
}
.fx-navshrink__links :deep(a:focus-visible) {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
/* 窄屏先收紧字号与间距，让品牌加三个链接全部可见；横向滚动只作兜底，不然末项会被卡片边缘切掉 */
@media (max-width: 420px) {
  .fx-navshrink {
    padding: 12px 12px;
    gap: 8px;
  }
  .fx-navshrink__brand {
    font-size: 16px;
  }
  .fx-navshrink__links {
    gap: 10px;
  }
  .fx-navshrink__links :deep(a) {
    font-size: 13px;
    padding: 8px 10px;
  }
  .fx-navshrink.is-compact {
    padding: 6px 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-navshrink,
  .fx-navshrink__brand,
  .fx-navshrink__links,
  .fx-navshrink__links :deep(a) {
    transition: none;
  }
}
</style>
`;export{e as default};