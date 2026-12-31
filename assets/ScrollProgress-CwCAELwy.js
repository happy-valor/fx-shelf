var e=`<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 进度轨道高度，单位 px */
    height?: number
    /** 章节名切换动画时长，单位 ms */
    labelDuration?: number
    /** 判定当前章节时，从视口顶部向下计算的偏移量，单位 px */
    chapterOffset?: number
    /** 进度条跟随滚动的平滑系数，0 表示直接跟随，越大越滞后 */
    smoothing?: number
  }>(),
  { height: 2, labelDuration: 260, chapterOffset: 120, smoothing: 0.18 },
)

const root = ref<HTMLDivElement>()
const pill = ref<HTMLDivElement>()
const chapter = ref('')
const oldChapter = ref('')
// 整页滚动（没有内部滚动容器）时进度条要 fixed 贴在视口顶部
const fixed = ref(false)

let scroller: HTMLElement | Window = window
let ro: ResizeObserver | null = null
let scrollRaf = 0, tweenRaf = 0, hideTimer = 0
let target = 0, current = 0, tweenFrom = 0, tweenStart = 0
let reduced = false

function findScroller(el: HTMLElement | null): HTMLElement | Window {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) return n
  }
  return window
}

function readScroll(): [number, number] {
  if (scroller === window) {
    return [window.scrollY, document.documentElement.scrollHeight - window.innerHeight]
  }
  const el = scroller as HTMLElement
  return [el.scrollTop, el.scrollHeight - el.clientHeight]
}

// cubic-bezier(0.22, 0.61, 0.36, 1)：二分求 x 对应的 t，再取 y，10 次足够平滑
function ease(x: number): number {
  const cx = (t: number) => 3 * t * (1 - t) * (1 - t) * 0.22 + 3 * t * t * (1 - t) * 0.36 + t * t * t
  const cy = (t: number) => 3 * t * (1 - t) * (1 - t) * 0.61 + 3 * t * t * (1 - t) + t * t * t
  let lo = 0, hi = 1
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (cx(m) < x) lo = m; else hi = m }
  return cy((lo + hi) / 2)
}

function apply() {
  const el = root.value
  if (!el) return
  el.style.setProperty('--fx-sp-p', String(current))
  const p = pill.value
  if (!p) return
  // 圆点中心的真实位置，标签按自身半宽夹住，靠近左右边缘时贴边不超屏
  const w = el.clientWidth
  const cx = current * (w - 6) + 3
  const half = p.offsetWidth / 2
  el.style.setProperty('--fx-sp-lx', \`\${Math.min(Math.max(cx, half + 2), w - half - 2)}px\`)
}

function tick() {
  // smoothing 换算成跟随时长：0.18 约 234ms，停止滚动后这么快收敛
  const dur = Math.min(0.6, Math.max(0, props.smoothing)) * 1300
  const k = Math.min(1, (performance.now() - tweenStart) / dur)
  if (k >= 1) {
    current = target
    tweenRaf = 0
  } else {
    current = tweenFrom + (target - tweenFrom) * ease(k)
    tweenRaf = requestAnimationFrame(tick)
  }
  apply()
}

// 每次滚动都从当前位置重新瞄准新目标，进度条不跳变也不会叠出多段动画
function startTween() {
  if (reduced || props.smoothing <= 0) {
    current = target
    apply()
    return
  }
  tweenFrom = current
  tweenStart = performance.now()
  if (!tweenRaf) tweenRaf = requestAnimationFrame(tick)
}

function syncChapter() {
  const win = scroller === window
  const scope = win ? document : (scroller as HTMLElement)
  const heads = [...scope.querySelectorAll('[data-chapter]')]
  if (!heads.length) { chapter.value = ''; oldChapter.value = ''; return }
  const top = win ? 0 : (scope as HTMLElement).getBoundingClientRect().top
  const line = top + Math.max(0, props.chapterOffset)
  // 取顶部已越过判定线的最后一个标题；都没越过时用第一个章节兜底
  let cur = heads[0]!
  for (const h of heads) if (h.getBoundingClientRect().top <= line) cur = h
  const name = cur.getAttribute('data-chapter') || ''
  if (name === chapter.value) return
  // 胶囊是条件渲染的，刚出现时 apply 还拿不到它的宽度，渲染完再补夹位
  nextTick(apply)
  // 挂载后的首次同步直接落位，不播入场动画
  if (reduced || !chapter.value) {
    chapter.value = name
    return
  }
  oldChapter.value = chapter.value
  chapter.value = name
  clearTimeout(hideTimer)
  // 快速连跨章节时，上一次的离场文字被直接覆盖，只播最新一次切换
  hideTimer = window.setTimeout(() => (oldChapter.value = ''), props.labelDuration)
}

function onScroll() {
  if (scrollRaf) return
  // 高频滚动合并到一帧里量一次
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0
    const [pos, total] = readScroll()
    target = total <= 0 ? 0 : Math.min(1, Math.max(0, pos / total))
    startTween()
    syncChapter()
  })
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  scroller = findScroller(root.value!.parentElement)
  fixed.value = scroller === window
  scroller.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  // 章节增删、页面高度变化都会改总滚动高度，重新测量并修正进度
  ro = new ResizeObserver(onScroll)
  ro.observe(scroller === window ? document.documentElement : (scroller as HTMLElement))
  onScroll()
})

onBeforeUnmount(() => {
  scroller.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  ro?.disconnect()
  cancelAnimationFrame(scrollRaf)
  cancelAnimationFrame(tweenRaf)
  clearTimeout(hideTimer)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-sp"
    :class="{ 'fx-sp--fixed': fixed }"
    :style="{ '--fx-sp-h': \`\${height}px\`, '--fx-sp-dur': \`\${labelDuration}ms\` }"
  >
    <div class="fx-sp__track" aria-hidden="true">
      <span class="fx-sp__bar"></span>
      <span class="fx-sp__dot"></span>
    </div>
    <div v-if="chapter || oldChapter" ref="pill" class="fx-sp__pill">
      <span v-if="oldChapter" :key="\`out-\${oldChapter}\`" class="fx-sp__text fx-sp__text--out" aria-hidden="true">{{ oldChapter }}</span>
      <span v-if="chapter" :key="\`in-\${chapter}\`" class="fx-sp__text fx-sp__text--in">{{ chapter }}</span>
    </div>
  </div>
</template>

<style scoped>
.fx-sp {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 3;
  width: 100%;
  /* 顶部留白给章节名胶囊让位，胶囊才不会溢出滚动容器被裁掉 */
  padding-top: 40px;
  background: var(--fx-surface, #fff);
}
.fx-sp--fixed {
  position: fixed;
}
.fx-sp__track {
  position: relative;
  height: var(--fx-sp-h);
  background: var(--fx-line, #d9dce1);
}
.fx-sp__bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: calc(var(--fx-sp-p, 0) * 100%);
  background: var(--fx-accent, #e5482d);
}
.fx-sp__dot {
  position: absolute;
  top: calc(50% - 3px);
  left: calc(var(--fx-sp-p, 0) * (100% - 6px));
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--fx-accent, #e5482d);
}
.fx-sp__pill {
  position: absolute;
  bottom: calc(var(--fx-sp-h) + 8px);
  left: var(--fx-sp-lx, 0px);
  transform: translateX(-50%);
  max-width: 160px;
  padding: 3px 10px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.08);
  font-size: 12px;
  line-height: 1.4;
  color: var(--fx-ink, #16181d);
}
.fx-sp__text {
  display: block;
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fx-sp__text--in {
  animation: fx-sp-in var(--fx-sp-dur) cubic-bezier(0.22, 0.61, 0.36, 1) both;
}
.fx-sp__text--out {
  position: absolute;
  left: 10px;
  right: 10px;
  top: 3px;
  animation: fx-sp-out var(--fx-sp-dur) cubic-bezier(0.22, 0.61, 0.36, 1) both;
}
@keyframes fx-sp-in {
  from { opacity: 0; transform: translateX(10px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes fx-sp-out {
  from { opacity: 1; transform: translateX(0); }
  to { opacity: 0; transform: translateX(-10px); }
}
@media (prefers-reduced-motion: reduce) {
  .fx-sp__text {
    animation: none;
  }
  .fx-sp__text--out {
    display: none;
  }
}
</style>
`;export{e as default};