var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 页码数量，决定圆点排列、可点击范围和胶囊移动距离 */
    pages?: number
    /** 胶囊从旧页码移动到目标页码的总时长，单位毫秒 */
    duration?: number
    /** 移动途中胶囊额外拉长的比例；0 表示几乎只平移，1 表示尽量覆盖途经页码 */
    stretch?: number
    /** 胶囊位移与收拢使用的缓动曲线 */
    easing?: string
  }>(),
  { pages: 5, duration: 420, stretch: 0.65, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
)

// 当前页做成可绑定的 v-model，宿主才能预置初始页码；不占规格里的四个参数
const current = defineModel<number>({ default: 1 })

const nav = ref<HTMLElement>()
const bar = ref<HTMLElement>()
let anim: Animation | undefined
let mq: MediaQueryList | undefined
let reduced = false

// 胶囊比页码文字左右各宽出一点，包住它才有"胶囊"的样子
const PAD = 5

const pageList = computed(() => Array.from({ length: Math.max(1, props.pages) }, (_, i) => i + 1))

const nums = () => [...nav.value!.querySelectorAll<HTMLElement>('.fx-ppill__num')]

// 页码宽度按实际元素量（1 和 10 不一样宽），距离按元素中心所在区段算
function targetGeom(page: number): [number, number] {
  const el = nums()[page - 1]
  if (!el) return [0, 0]
  return [el.offsetLeft - PAD, el.offsetWidth + PAD * 2]
}

// 快速连点时要从胶囊此刻的实时位置和宽度接着走，所以读计算样式，不记起点
function liveGeom(): [number, number] {
  const el = bar.value!
  const cs = getComputedStyle(el)
  const x = cs.transform === 'none' ? 0 : new DOMMatrixReadOnly(cs.transform).m41
  return [x, parseFloat(cs.width) || 0]
}

function stopBar() {
  anim?.cancel()
  anim = undefined
}

function setBar(page: number, dur: number) {
  const el = bar.value!
  const from = liveGeom()
  stopBar()
  const [a1, w1] = targetGeom(page)
  // 先把终态写进内联样式：动画中途被打断、或被取消时，元素落点就是这里
  el.style.transform = \`translateX(\${a1}px)\`
  el.style.width = \`\${w1}px\`
  if (!dur) return
  const [a0, w0] = from
  const dir = a1 >= a0 ? 1 : -1
  const span = dir > 0 ? a1 + w1 - a0 : a0 + w0 - a1
  // 拉伸段的引导边必须够到目标页码外沿，否则胶囊会在到达前脱节
  const peak = Math.max(w0 + (span - w0) * props.stretch, w1)
  const peakX = dir > 0 ? a1 + w1 - peak : a1
  anim = el.animate(
    [
      { transform: \`translateX(\${a0}px)\`, width: \`\${w0}px\`, easing: props.easing },
      { transform: \`translateX(\${peakX}px)\`, width: \`\${peak}px\`, offset: 0.55, easing: props.easing },
      { transform: \`translateX(\${a1}px)\`, width: \`\${w1}px\` },
    ],
    { duration: dur, fill: 'both' },
  )
  anim.onfinish = () => (anim = undefined)
}

function go(page: number) {
  if (page === current.value || props.pages < 2) return
  current.value = page
  setBar(page, reduced ? 0 : props.duration)
}

function onMq() {
  reduced = mq!.matches
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMq)
  if (bar.value) setBar(current.value, 0)
})

// pages 变了页码全要重排，动画没有延续的意义：停掉、重测、立即对齐
watch(
  () => props.pages,
  async () => {
    stopBar()
    if (current.value > props.pages) current.value = Math.max(1, props.pages)
    await nextTick()
    if (nav.value && bar.value) setBar(current.value, 0)
  },
)

onBeforeUnmount(() => {
  stopBar()
  mq?.removeEventListener('change', onMq)
})
<\/script>

<template>
  <nav ref="nav" class="fx-ppill" aria-label="分页">
    <span v-if="pages >= 2" ref="bar" class="fx-ppill__bar" aria-hidden="true" />
    <button
      v-for="p in pageList"
      :key="p"
      type="button"
      class="fx-ppill__num"
      :class="{ 'is-current': p === current }"
      :aria-current="p === current ? 'true' : undefined"
      :aria-label="\`第 \${p} 页\`"
      @click="go(p)"
    >
      {{ p }}
    </button>
  </nav>
</template>

<style scoped>
.fx-ppill {
  position: relative;
  display: flex;
  font-size: 16px;
}
.fx-ppill__bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0;
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
  box-shadow: 0 3px 10px rgb(0 0 0 / 0.16);
}
.fx-ppill__num {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 44px;
  padding: 11px 6px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: color 0.18s linear;
}
.fx-ppill__num.is-current {
  color: var(--fx-surface, #fff);
}
.fx-ppill__num:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-ppill__num {
    transition: none;
  }
}
</style>
`;export{e as default};