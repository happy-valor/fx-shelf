var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 左侧步骤内容；至少 2 项才能看到状态切换 */
    steps?: { title: string; body: string }[]
    /** 右侧状态图吸顶距离，单位 px */
    stickyTop?: number
    /** 标记移动、连线生长、节点切换的时长，单位 ms */
    transitionDuration?: number
    /** 当前节点相对普通节点的放大倍数 */
    activeScale?: number
    /** 每个步骤块最小高度，用于控制滚动节奏 */
    stepMinHeight?: string
  }>(),
  { steps: () => [], stickyTop: 96, transitionDuration: 420, activeScale: 1.18, stepMinHeight: '70vh' },
)

// 普通节点直径 14px：模板里要按这个数值排节点和连线段的绝对位置
const NODE = 14

const root = ref<HTMLDivElement>()
const idx = ref(0)
const gap = ref(48)
const reduced = ref(false)

// steps 少于 2 项（含空数组）时状态图也要有一个节点和一个标记
const nodeCount = computed(() => Math.max(1, props.steps.length))
const segCount = computed(() => nodeCount.value - 1)

let scroller: HTMLElement | null = null
let raf = 0
let mql: MediaQueryList | null = null

// 只响应最近的可滚动祖先，页面滚动和组件内滚动都能用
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
  // 视口矮时节点间距压到最小 24px，状态图不会顶穿吸顶区
  gap.value = Math.max(24, Math.min(48, Math.round(scroller.clientHeight * 0.16)))
  const mid = scroller.getBoundingClientRect().top + scroller.clientHeight / 2
  // 每次现查步骤块：steps 增删后不用重新挂监听
  const blocks = Array.from(root.value?.querySelectorAll('.fx-steps__step') ?? []) as HTMLElement[]
  let cur = 0
  blocks.forEach((b, i) => {
    const r = b.getBoundingClientRect()
    if (r.top + r.height / 2 <= mid) cur = i
  })
  idx.value = cur
}

function onScroll() {
  // 滚动高频，逐帧合并；快速滚动跳过多个步骤时直接按最终位置落状态
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    apply()
  })
}

function onMotionChange() {
  reduced.value = mql?.matches ?? false
}

onMounted(() => {
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mql.matches
  scroller = findScroller(root.value!)
  mql.addEventListener('change', onMotionChange)
  scroller.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  apply()
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  mql?.removeEventListener('change', onMotionChange)
  scroller?.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  scroller = null
})
<\/script>

<template>
  <div ref="root" class="fx-steps" :style="{ '--fx-steps-gap': \`\${gap}px\`, '--fx-steps-dur': \`\${transitionDuration}ms\` }">
    <div class="fx-steps__list">
      <section v-for="(s, i) in steps" :key="i" class="fx-steps__step" :style="{ minHeight: stepMinHeight }">
        <h3 class="fx-steps__title">{{ s.title }}</h3>
        <p class="fx-steps__body">{{ s.body }}</p>
      </section>
    </div>
    <aside class="fx-steps__rail" :style="{ top: \`\${stickyTop}px\` }" aria-hidden="true">
      <div class="fx-steps__track" :style="{ height: \`\${segCount * gap + NODE}px\` }">
        <span v-for="n in segCount" :key="\`seg-\${n}\`" class="fx-steps__seg" :style="{ top: \`\${(n - 1) * gap + NODE / 2}px\`, height: \`\${gap}px\` }">
          <i class="fx-steps__fill" :class="{ 'is-on': idx >= n }" />
        </span>
        <span class="fx-steps__marker" :style="{ transform: \`translateY(\${idx * gap}px)\` }" />
        <span v-for="n in nodeCount" :key="\`node-\${n}\`" class="fx-steps__node" :class="{ 'is-active': idx === n - 1, 'is-done': idx > n - 1 }" :style="{ top: \`\${(n - 1) * gap}px\`, transform: idx === n - 1 && !reduced ? \`scale(\${activeScale})\` : '' }" />
      </div>
      <div class="fx-steps__caption">
        <Transition name="fx-steps-cap">
          <span class="fx-steps__cap" :key="idx">{{ steps[idx]?.title ?? '' }}</span>
        </Transition>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.fx-steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px 20px;
  max-width: 100%;
}
.fx-steps__list {
  min-width: 0;
}
.fx-steps__step {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  box-sizing: border-box;
}
.fx-steps__title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--fx-ink, #16181d);
}
.fx-steps__body {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-steps__rail {
  position: sticky;
  align-self: start;
}
.fx-steps__track {
  position: relative;
  width: 26px;
}
.fx-steps__seg {
  position: absolute;
  left: calc(50% - 1px);
  width: 2px;
  background: var(--fx-line, #d9dce1);
}
.fx-steps__fill {
  /* 强调色段用 scaleY 生长/收回：origin 在顶部，向下生长、向上收回都从一个端点开始 */
  position: absolute;
  inset: 0;
  background: var(--fx-accent, #e5482d);
  transform: scaleY(0);
  transform-origin: 50% 0;
}
.fx-steps__fill,
.fx-steps__marker,
.fx-steps__node {
  transition: transform var(--fx-steps-dur, 420ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-steps__fill.is-on {
  transform: scaleY(1);
}
.fx-steps__marker {
  position: absolute;
  top: -6px;
  left: 0;
  width: 26px;
  height: 26px;
  box-sizing: border-box;
  border: 2px solid var(--fx-accent, #e5482d);
  border-radius: 7px;
}
.fx-steps__node {
  position: absolute;
  left: 6px;
  width: 14px;
  height: 14px;
  box-sizing: border-box;
  border: 2px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  opacity: 0.35;
  transition:
    transform var(--fx-steps-dur, 420ms) cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--fx-steps-dur, 420ms) cubic-bezier(0.22, 1, 0.36, 1),
    background-color var(--fx-steps-dur, 420ms) cubic-bezier(0.22, 1, 0.36, 1),
    border-color var(--fx-steps-dur, 420ms) cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow var(--fx-steps-dur, 420ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-steps__node.is-done {
  opacity: 0.65;
}
.fx-steps__node.is-active {
  opacity: 1;
  border-color: var(--fx-accent, #e5482d);
  background: var(--fx-accent, #e5482d);
  box-shadow: 0 6px 16px color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent);
}
.fx-steps__caption {
  position: relative;
  margin-top: 14px;
  min-height: 16px;
  text-align: center;
}
.fx-steps__cap {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
.fx-steps-cap-enter-active,
.fx-steps-cap-leave-active {
  transition:
    opacity 240ms ease 60ms,
    transform 240ms ease 60ms;
}
.fx-steps-cap-leave-active {
  /* 旧标题抽离文档流，和新标题在原地交错而不是把新标题挤下去 */
  position: absolute;
  left: 0;
  right: 0;
}
.fx-steps-cap-enter-from,
.fx-steps-cap-leave-to {
  opacity: 0;
}
.fx-steps-cap-enter-from {
  transform: translateY(6px);
}
.fx-steps-cap-leave-to {
  transform: translateY(-6px);
}
@media (prefers-reduced-motion: reduce) {
  .fx-steps__fill,
  .fx-steps__marker,
  .fx-steps__node,
  .fx-steps-cap-enter-active,
  .fx-steps-cap-leave-active {
    transition: none;
  }
}
</style>
`;export{e as default};