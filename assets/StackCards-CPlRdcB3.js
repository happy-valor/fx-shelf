var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 卡片数量，至少 2 张才能形成明显换卡效果 */
    count?: number
    /** 相邻卡片之间的堆叠错位距离，单位为像素 */
    offset?: number
    /** 单次换卡动画时长，单位为毫秒 */
    duration?: number
    /** 最上面卡片移到最底时向外绕行的距离，单位为像素 */
    arc?: number
  }>(),
  { count: 4, offset: 16, duration: 420, arc: 28 },
)

const CARD_HEIGHT = 120
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

const root = ref<HTMLDivElement>()
const width = ref(0)
const leaving = ref<number[]>([])
const anims: Animation[] = []
let observer: ResizeObserver | undefined
let leaveTimer = 0

const clamp = (v: number) => Math.max(0, Math.round(v))
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

// order：堆叠顺序，第一个是顶牌；liveIds：页面上存在的卡片，顺序稳定，
// 换牌只改 order 不动 DOM，动画才不会被节点搬移打断
const liveIds = ref<number[]>(range(clamp(props.count)))
const order = ref<number[]>([...liveIds.value])

// 窄容器里错位和绕行按比例缩小，卡片不出容器
const eff = computed(() => (width.value ? Math.min(1, width.value / 280) : 1))
const off = computed(() => Math.round(props.offset * eff.value))
const arcPx = computed(() => Math.round(props.arc * eff.value))

const pos = computed(() => {
  const m = new Map<number, number>()
  order.value.forEach((id, i) => m.set(id, i))
  return m
})

function place(p: number, n: number) {
  return {
    transform: \`translate(\${p * off.value}px, \${p * off.value}px) scale(\${1 - p * 0.04})\`,
    opacity: String(p === n - 1 ? 0.72 : 1),
  }
}

function reduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function advance() {
  const n = order.value.length
  if (n < 2) return
  // 先记下每张卡片当前的视觉位置：动画没结束就再点，也从当前位置接着走，不跳回原位
  const from = new Map<number, { transform: string; opacity: string }>()
  for (const id of order.value) {
    const el = root.value?.querySelector<HTMLElement>(\`[data-card="\${id}"]\`)
    if (el) from.set(id, { transform: getComputedStyle(el).transform, opacity: getComputedStyle(el).opacity })
  }
  for (const a of anims.splice(0)) a.cancel()
  order.value = [...order.value.slice(1), order.value[0]!]
  if (reduced()) return
  order.value.forEach((id, p) => {
    const el = root.value?.querySelector<HTMLElement>(\`[data-card="\${id}"]\`)
    if (!el) return
    const start = from.get(id) ?? { transform: 'none', opacity: '1' }
    const to = place(p, n)
    const keyframes =
      p === n - 1
        ? [start, { transform: \`translate(\${arcPx.value}px, \${-arcPx.value * 0.4}px) scale(1)\`, opacity: '1', offset: 0.4 }, to]
        : [start, to]
    const anim = el.animate(keyframes, {
      duration: props.duration,
      delay: p === 0 ? 0 : (p - 1) * 40,
      easing: EASE,
    })
    anim.onfinish = () => anim.cancel()
    anims.push(anim)
  })
}

function flushLeaving() {
  window.clearTimeout(leaveTimer)
  order.value = order.value.filter((id) => !leaving.value.includes(id))
  liveIds.value = order.value
  leaving.value = []
}

watch(
  () => props.count,
  () => {
    window.clearTimeout(leaveTimer)
    const n = clamp(props.count)
    // 正在淡出的卡片又被要回来，直接归队，不重放动画
    leaving.value = leaving.value.filter((id) => id >= n)
    for (const id of order.value) if (id >= n && !leaving.value.includes(id)) leaving.value.push(id)
    for (let id = 0; id < n; id++)
      if (!order.value.includes(id)) {
        order.value.push(id)
        liveIds.value.push(id)
      }
    if (!leaving.value.length) return
    if (reduced()) {
      flushLeaving()
      return
    }
    leaveTimer = window.setTimeout(flushLeaving, props.duration)
  },
)

onMounted(() => {
  observer = new ResizeObserver((entries) => (width.value = entries[0]!.contentRect.width))
  observer.observe(root.value!)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  window.clearTimeout(leaveTimer)
  for (const a of anims.splice(0)) a.cancel()
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-stack"
    :style="{ height: CARD_HEIGHT + (order.length - 1) * off + 'px' }"
  >
    <button
      v-for="id in liveIds"
      :key="id"
      type="button"
      class="fx-stack__card"
      :class="{ 'is-top': pos.get(id) === 0, 'is-leaving': leaving.includes(id) }"
      :data-card="id"
      :style="{
        width: \`calc(100% - \${(order.length - 1) * off}px)\`,
        height: CARD_HEIGHT + 'px',
        zIndex: order.length - (pos.get(id) ?? 0),
        '--tx': (pos.get(id) ?? 0) * off + 'px',
        '--ty': (pos.get(id) ?? 0) * off + 'px',
        '--sc': String(1 - (pos.get(id) ?? 0) * 0.04),
        '--op': (pos.get(id) ?? 0) === order.length - 1 ? '0.72' : '1',
        animationDuration: duration + 'ms',
      }"
      :tabindex="pos.get(id) === 0 ? 0 : -1"
      :aria-hidden="pos.get(id) === 0 ? undefined : 'true'"
      @click="advance"
    >
      <slot name="card" :id="id" />
    </button>
  </div>
</template>

<style scoped>
.fx-stack {
  position: relative;
  width: 100%;
  max-width: 100%;
}
.fx-stack__card {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  padding: 0 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 20px;
  font-weight: 600;
  text-align: left;
  box-shadow: 0 6px 16px rgb(0 0 0 / 0.08);
  transform: translate(var(--tx, 0), var(--ty, 0)) scale(var(--sc, 1));
  opacity: var(--op, 1);
  animation-name: fx-stack-in;
  cursor: default;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}
.fx-stack__card.is-top {
  border-color: color-mix(in oklab, var(--fx-accent, #e5482d) 55%, var(--fx-line, #d9dce1));
  cursor: pointer;
}
/* 只有顶牌响应点击，误点下面的卡片不换卡 */
.fx-stack__card:not(.is-top) {
  pointer-events: none;
}
.fx-stack__card.is-top:hover {
  border-color: var(--fx-accent, #e5482d);
  box-shadow: 0 8px 20px rgb(0 0 0 / 0.12);
}
.fx-stack__card:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-stack__card.is-leaving {
  animation-name: fx-stack-out;
  animation-fill-mode: forwards;
  pointer-events: none;
}
@keyframes fx-stack-in {
  from {
    opacity: 0;
  }
}
@keyframes fx-stack-out {
  to {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-stack__card {
    animation: none;
    transition: none;
  }
}
</style>
`;export{e as default};