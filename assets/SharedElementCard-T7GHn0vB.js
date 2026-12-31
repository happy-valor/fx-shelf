var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
type Rect = { top: number; left: number; width: number; height: number }
const props = withDefaults(
  defineProps<{
    /** 卡片数据：标题、列表里的一行摘要、详情正文 */
    items: { title: string; summary: string; body: string }[]
    /** 展开和收回的几何过渡时长，单位毫秒 */
    duration?: number
    /** 几何过渡曲线 */
    easing?: string
    /** 详情面板目标宽度，单位像素 */
    detailWidth?: number
    /** 详情面板目标高度，单位像素 */
    detailHeight?: number
    /** 卡片和详情面板的圆角半径，单位像素 */
    radius?: number
  }>(),
  { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', detailWidth: 420, detailHeight: 320, radius: 12 },
)
const closeEl = ref<HTMLButtonElement>()
const maskEl = ref<HTMLElement>()
const openIndex = ref(-1)
const expanded = ref(false), closing = ref(false), lost = ref(false), reduced = ref(false)
const rect = ref<Rect>({ top: 0, left: 0, width: 0, height: 0 })
const current = computed(() => (openIndex.value >= 0 ? props.items[openIndex.value]! : null))
// 详情层是 detached 的 fixed 元素，几何只能写在 style 里
let originEl: HTMLButtonElement | null = null
let timers: number[] = []
let mq: MediaQueryList | null = null
// fixed 不一定相对视口：外层有 transform 或 contain 时相对那一层。遮罩铺满它，量遮罩就知道原点、大小和缩放
function frame() {
  const m = maskEl.value!, r = m.getBoundingClientRect()
  return { x: r.left, y: r.top, w: m.offsetWidth, h: m.offsetHeight, k: r.width / m.offsetWidth || 1 }
}
function targetRect(): Rect {
  const { w: vw, h: vh } = frame()
  const width = Math.min(props.detailWidth, vw * 0.92)
  const height = Math.min(props.detailHeight, vh * 0.92)
  return { top: (vh - height) / 2, left: (vw - width) / 2, width, height }
}
// 卡片可能部分滚出视口，取可见部分，详情才从看得见的位置展开
function visibleRect(el: HTMLElement): Rect | null {
  const r = el.getBoundingClientRect(), f = frame()
  const left = Math.max(0, (r.left - f.x) / f.k), top = Math.max(0, (r.top - f.y) / f.k)
  const width = Math.min(f.w, (r.right - f.x) / f.k) - left
  const height = Math.min(f.h, (r.bottom - f.y) / f.k) - top
  return width > 0 && height > 0 ? { top, left, width, height } : null
}
function open(i: number, e: Event) {
  // 动画进行中再点其他卡片直接忽略，避免同时出现多个详情层
  if (openIndex.value !== -1) return
  const el = e.currentTarget as HTMLButtonElement
  rect.value = visibleRect(el) ?? targetRect()
  originEl = el
  openIndex.value = i
  expanded.value = closing.value = lost.value = false
  // 隔两帧再改成目标 rect：先让浏览器画出卡片原位的样子，transition 才有起点
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (openIndex.value < 0) return
      rect.value = targetRect()
      expanded.value = true
      closeEl.value?.focus()
    }),
  )
}
function close() {
  if (openIndex.value === -1 || closing.value) return
  closing.value = true
  expanded.value = false
  const fade = reduced.value ? 0 : props.duration * 0.4
  timers.push(
    window.setTimeout(() => {
      const back = originEl && visibleRect(originEl)
      if (back) rect.value = back
      else lost.value = true // 原卡片没了：详情层就地淡出，不报错
    }, fade),
  )
  timers.push(window.setTimeout(finish, fade + (reduced.value ? 0 : props.duration)))
}
function finish() {
  openIndex.value = -1
  closing.value = false
  expanded.value = false
  const el = originEl
  originEl = null
  // 等卡片去掉 is-hidden 再回焦，隐藏元素聚焦不了
  nextTick(() => el?.focus())
}
function onResize() {
  // 详情开着时窗口变了，重算目标 rect；transition 还在，会平滑跟随
  if (openIndex.value !== -1 && !closing.value) rect.value = targetRect()
}
const syncReduced = () => { reduced.value = mq?.matches ?? false }
const panelStyle = computed(() => ({
  top: \`\${rect.value.top}px\`,
  left: \`\${rect.value.left}px\`,
  width: \`\${rect.value.width}px\`,
  height: \`\${rect.value.height}px\`,
  borderRadius: \`\${props.radius}px\`,
  // 原卡片没了就没有可缩回的几何，改成就地淡出
  transitionProperty: lost.value ? 'opacity' : 'top, left, width, height, border-radius',
  transitionDuration: \`\${reduced.value ? 0 : lost.value ? props.duration * 0.4 : props.duration}ms\`,
  transitionTimingFunction: props.easing,
}))
onMounted(() => {
  window.addEventListener('resize', onResize)
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  mq.addEventListener('change', syncReduced)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  mq?.removeEventListener('change', syncReduced)
  timers.forEach(clearTimeout)
  timers = []
})
<\/script>
<template>
  <div class="fx-se" :style="{ '--fx-se-dur': \`\${duration}ms\` }">
    <div class="fx-se__grid">
      <button
        v-for="(item, i) in items"
        :key="i"
        type="button"
        class="fx-se__card"
        :class="{ 'is-hidden': openIndex === i }"
        :style="{ borderRadius: \`\${radius}px\` }"
        :aria-expanded="openIndex === i"
        @click="open(i, $event)"
      >
        <span class="fx-se__card-title">{{ item.title }}</span>
        <span class="fx-se__card-summary">{{ item.summary }}</span>
      </button>
    </div>
    <div ref="maskEl" class="fx-se__mask" :class="{ 'is-on': expanded && !lost }"></div>
    <template v-if="current">
      <div
        class="fx-se__panel"
        :class="{ 'is-on': expanded && !lost, 'is-closing': closing, 'is-lost': lost && closing }"
        :style="panelStyle"
        role="dialog"
        :aria-label="current.title"
        @keydown.esc="close"
      >
        <div class="fx-se__content">
          <button ref="closeEl" type="button" class="fx-se__close" aria-label="关闭" @click="close">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" />
            </svg>
          </button>
          <h3 class="fx-se__title">{{ current.title }}</h3>
          <p class="fx-se__body">{{ current.body }}</p>
        </div>
      </div>
    </template>
  </div>
</template>
<style scoped>
.fx-se { max-width: 100%; }
.fx-se__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}
.fx-se__card {
  display: grid;
  gap: 6px;
  padding: 12px 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease-out, box-shadow 0.2s ease-out;
}
.fx-se__card:hover {
  border-color: color-mix(in srgb, var(--fx-ink) 35%, var(--fx-line));
  box-shadow: 0 4px 14px color-mix(in srgb, var(--fx-ink) 12%, transparent);
}
.fx-se__card:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
/* 展开期间原卡片只藏不删，占位不动，列表不重排 */
.fx-se__card.is-hidden { visibility: hidden; }
.fx-se__card-title { font-size: 15px; font-weight: 600; }
.fx-se__card-summary { font-size: 12.5px; color: color-mix(in srgb, var(--fx-ink) 65%, transparent); }
.fx-se__mask {
  position: fixed;
  inset: 0;
  background: rgb(0 0 0 / 0.5);
  opacity: 0;
  pointer-events: none;
  transition: opacity calc(var(--fx-se-dur) * 0.7);
}
.fx-se__mask.is-on { opacity: 1; pointer-events: auto; }
.fx-se__panel {
  position: fixed;
  box-sizing: border-box;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  box-shadow: 0 20px 50px rgb(0 0 0 / 0.3);
}
/* 原卡片没了：详情层就地淡出（过渡属性已切到 opacity） */
.fx-se__panel.is-lost { opacity: 0; }
.fx-se__content {
  height: 100%;
  box-sizing: border-box;
  padding: 16px 44px 16px 18px;
  opacity: 0;
  transform: translateY(8px);
  transition: opacity calc(var(--fx-se-dur) * 0.6) calc(var(--fx-se-dur) * 0.28),
    transform calc(var(--fx-se-dur) * 0.6) calc(var(--fx-se-dur) * 0.28);
}
.fx-se__panel.is-on .fx-se__content { opacity: 1; transform: none; }
.fx-se__panel.is-closing .fx-se__content { transition-duration: calc(var(--fx-se-dur) * 0.4); transition-delay: 0ms; }
.fx-se__title { margin: 0 0 8px; font-size: 17px; font-weight: 600; }
.fx-se__body {
  max-height: 100%;
  margin: 0;
  overflow-y: auto;
  font-size: 13.5px;
  line-height: 1.7;
  color: color-mix(in srgb, var(--fx-ink) 80%, transparent);
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--fx-ink) 40%, var(--fx-line)) transparent;
}
.fx-se__close {
  position: absolute;
  top: 10px;
  right: 10px;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: none;
  color: var(--fx-accent, #e5482d);
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}
.fx-se__close:hover {
  border-color: color-mix(in srgb, var(--fx-accent) 40%, transparent);
  background: color-mix(in srgb, var(--fx-accent) 10%, transparent);
}
.fx-se__close:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .fx-se__mask, .fx-se__content, .fx-se__card, .fx-se__close { transition: none; }
}
</style>
`;export{e as default};