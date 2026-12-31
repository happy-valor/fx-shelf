var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 下划线滑动、内容切换和高度过渡的时长，单位毫秒 */
    duration?: number
    /** 内容面板滑入滑出的水平距离，单位像素 */
    contentDistance?: number
    /** 下划线粗细，单位像素 */
    underlineThickness?: number
    /** 下划线与内容切换的缓动曲线 */
    easing?: string
  }>(),
  { duration: 320, contentDistance: 28, underlineThickness: 3, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
)

const list = ref<HTMLElement>()
const body = ref<HTMLElement>()
const bar = ref<HTMLElement>()
let cur = 0
let reduced = false
let mo: MutationObserver | undefined
let mq: MediaQueryList | undefined

const tabEls = () => [...list.value!.querySelectorAll<HTMLElement>('[data-fx-tab]')]
const panelEls = () => [...body.value!.querySelectorAll<HTMLElement>('[data-fx-panel]')]

function setPanel(el: HTMLElement, dur: number, x: number, opacity: number) {
  const s = el.style
  s.transitionDuration = \`\${dur}ms\`
  s.transitionTimingFunction = props.easing
  s.transform = x ? \`translateX(\${x}px)\` : 'none'
  s.opacity = \`\${opacity}\`
  s.pointerEvents = opacity ? '' : 'none'
}

// 下划线对齐的是文字而不是按钮：按钮有内边距，文字宽度才是规格要求的宽度
function alignBar(dur: number) {
  const el = bar.value, listEl = list.value, tab = tabEls()[cur]
  if (!el || !listEl || !tab) return
  const range = document.createRange()
  range.selectNodeContents(tab)
  const tr = range.getBoundingClientRect()
  const lr = listEl.getBoundingClientRect()
  const br = tab.getBoundingClientRect()
  el.style.transitionDuration = \`\${dur}ms\`
  el.style.transform = \`translateX(\${tr.left - lr.left + listEl.scrollLeft}px)\`
  el.style.width = \`\${tr.width}px\`
  el.style.top = \`\${br.bottom - lr.top + listEl.scrollTop + 6}px\`
}

function setHeight(dur: number) {
  const el = body.value, panel = panelEls()[cur]
  if (!el || !panel) return
  el.style.transitionDuration = \`\${dur}ms\`
  el.style.height = \`\${panel.offsetHeight}px\`
}

function switchTo(i: number) {
  const tabs = tabEls(), panels = panelEls()
  if (!tabs[i] || !panels[i]) return
  if (i === cur) {
    // 点当前标签不播切换，只重新测量对齐
    alignBar(0)
    setHeight(0)
    return
  }
  const dur = reduced ? 0 : props.duration
  // 方向按标签的视觉左右判断；RTL 下 getBoundingClientRect 已是视觉坐标，方向自动反转
  const dir = tabs[i].getBoundingClientRect().left >= tabs[cur]!.getBoundingClientRect().left ? 1 : -1
  setPanel(panels[cur]!, dur, -dir * props.contentDistance, 0)
  // 新面板先以 0 时长跳到进入位并强制回流，滑入才从这里起步，而不是把旧状态再播一遍
  setPanel(panels[i]!, 0, dir * props.contentDistance, 0)
  void panels[i]!.offsetHeight
  setPanel(panels[i]!, dur, 0, 1)
  tabs.forEach((t, n) => t.setAttribute('aria-selected', String(n === i)))
  cur = i
  setHeight(dur)
  alignBar(dur)
}

function onClick(e: MouseEvent) {
  const t = (e.target as HTMLElement).closest('[data-fx-tab]')
  if (!t) return
  switchTo(tabEls().indexOf(t as HTMLElement))
}

// 文字或窗口宽度变化：无动画重新对齐
function snap() {
  alignBar(0)
  setHeight(0)
}

function onMotion() {
  reduced = mq!.matches
}

onMounted(() => {
  tabEls().forEach((t, i) => {
    t.setAttribute('role', 'tab')
    t.setAttribute('aria-selected', String(i === cur))
  })
  const tabs = tabEls()
  panelEls().forEach((p, i) => {
    p.setAttribute('role', 'tabpanel')
    // 隐藏的起始也停在进入位：下次切回来才有滑入的起点，而不是原地淡入
    if (i !== cur) {
      const dir = tabs[i]!.getBoundingClientRect().left >= tabs[cur]!.getBoundingClientRect().left ? 1 : -1
      setPanel(p, 0, dir * props.contentDistance, 0)
    }
  })
  alignBar(0)
  setHeight(0)
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMotion)
  window.addEventListener('resize', snap)
  mo = new MutationObserver(snap)
  mo.observe(list.value!, { childList: true, subtree: true, characterData: true })
})

onBeforeUnmount(() => {
  mo?.disconnect()
  window.removeEventListener('resize', snap)
  mq?.removeEventListener('change', onMotion)
})
<\/script>

<template>
  <div class="fx-tabs">
    <div
      ref="list"
      class="fx-tabs__list"
      role="tablist"
      :style="{ paddingBottom: \`\${underlineThickness + 6}px\` }"
      @click="onClick"
    >
      <slot name="tabs" />
      <span
        ref="bar"
        class="fx-tabs__bar"
        :style="{ height: \`\${underlineThickness}px\`, transitionTimingFunction: easing }"
        aria-hidden="true"
      ></span>
    </div>
    <div ref="body" class="fx-tabs__body" :style="{ transitionTimingFunction: easing }">
      <slot name="panels" />
    </div>
  </div>
</template>

<style scoped>
.fx-tabs {
  max-width: 100%;
  color: var(--fx-ink, #16181d);
}
.fx-tabs__list {
  position: relative;
  display: flex;
  gap: 4px;
  max-width: 100%;
  overflow-x: auto;
}
.fx-tabs__bar {
  position: absolute;
  left: 0;
  top: 0;
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
  /* 下划线贴在标签下方，不该挡住标签点击 */
  pointer-events: none;
  transition-property: transform, width;
}
.fx-tabs__body {
  position: relative;
  overflow: hidden;
  transition-property: height;
}
:slotted([data-fx-tab][aria-selected='true']) {
  color: var(--fx-accent, #e5482d);
}
:slotted([data-fx-panel]) {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  transition-property: transform, opacity;
}
@media (prefers-reduced-motion: reduce) {
  .fx-tabs__bar,
  .fx-tabs__body,
  :slotted([data-fx-panel]) {
    transition-property: none;
  }
}
</style>
`;export{e as default};