var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 通知堆叠的屏幕角落 */
    position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
    /** 单条通知滑入、滑出和补位的时长，单位毫秒 */
    duration?: number
    /** 通知停留多久后自动滑出；0 表示不自动关闭 */
    autoClose?: number
    /** 最多同时显示的通知条数，超出时最远端先退场 */
    maxVisible?: number
    /** 通知之间的间距，单位像素 */
    stackGap?: number
  }>(),
  { position: 'bottom-right', duration: 320, autoClose: 4000, maxVisible: 3, stackGap: 12 },
)

interface Notice {
  id: number
  title: string
  leaving: boolean
  /** 实测高度，补位距离靠它累加，长文案换行也不会让位错 */
  h: number
  /** 当前让位位移；退场后冻结，不再跟别人补位 */
  y: number
}

const items = ref<Notice[]>([])
const nodes = new Map<number, HTMLElement>()
const timers = new Set<ReturnType<typeof setTimeout>>()
let seq = 0

const atBottom = computed(() => props.position.startsWith('bottom'))
const atTop = computed(() => props.position.startsWith('top'))
const atLeft = computed(() => props.position.endsWith('left'))

function after(ms: number, fn: () => void) {
  const t = setTimeout(() => {
    timers.delete(t)
    fn()
  }, ms)
  timers.add(t)
}

// 越晚加入的越贴边；每条的让位距离 = 比它更贴边的通知总高加间距
function relayout() {
  let acc = 0
  for (let i = items.value.length - 1; i >= 0; i--) {
    const it = items.value[i]!
    if (it.leaving) continue
    it.y = atBottom.value ? -acc : acc
    acc += it.h + props.stackGap
  }
}

function push(title: string) {
  const it: Notice = { id: ++seq, title, leaving: false, h: 0, y: 0 }
  items.value.push(it)
  if (props.autoClose > 0) after(props.autoClose, () => startExit(it.id))
  const alive = items.value.filter((n) => !n.leaving)
  if (alive.length > props.maxVisible) startExit(alive[0]!.id) // 最早那条离边缘最远
  nextTick(() => {
    const el = nodes.get(it.id)
    if (el) it.h = el.offsetHeight
    relayout()
  })
}

function startExit(id: number) {
  const it = items.value.find((n) => n.id === id)
  if (!it || it.leaving) return // 退场过的不再重复退场
  it.leaving = true
  relayout() // 其余通知向边缘补位，和退场同时开始
  after(props.duration + 80, () => {
    items.value = items.value.filter((n) => n.id !== id)
    nodes.delete(id)
  })
}

function setNode(el: unknown, id: number) {
  if (el instanceof HTMLElement) nodes.set(id, el)
  else nodes.delete(id)
}

onBeforeUnmount(() => {
  for (const t of timers) clearTimeout(t)
  timers.clear()
})

defineExpose({ push })
<\/script>

<template>
  <div
    class="fx-toast"
    :class="[atTop ? 'is-top' : 'is-bottom', atLeft ? 'is-left' : 'is-right']"
    :style="{ '--fx-toast-dur': \`\${duration}ms\` }"
    role="status"
    aria-live="polite"
  >
    <div v-for="it in items" :key="it.id" class="fx-toast__slot" :style="{ transform: \`translateY(\${it.y}px)\` }">
      <div class="fx-toast__card" :class="it.leaving ? 'is-out' : 'is-in'" :ref="(el) => setNode(el, it.id)">
        <p class="fx-toast__title">{{ it.title }}</p>
        <button type="button" class="fx-toast__close" aria-label="关闭通知" @click="startExit(it.id)">
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-toast {
  --fx-edge: 16px;
  position: fixed;
  top: 0;
  z-index: 50;
  width: min(360px, 100vw);
  height: 100%;
  pointer-events: none;
}
.fx-toast.is-right {
  right: 0;
  --fx-from-x: calc(100% + var(--fx-edge));
}
.fx-toast.is-left {
  left: 0;
  --fx-from-x: calc(-100% - var(--fx-edge));
}
.fx-toast__slot {
  position: absolute;
  left: var(--fx-edge);
  right: var(--fx-edge);
  /* 补位和退场用同一曲线，进入的滑行动画在卡片层，互不覆盖 */
  transition: transform var(--fx-toast-dur, 320ms) cubic-bezier(0.4, 0, 0.2, 1);
}
.fx-toast.is-top .fx-toast__slot {
  top: var(--fx-edge);
}
.fx-toast.is-bottom .fx-toast__slot {
  bottom: var(--fx-edge);
}
.fx-toast__card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--fx-ink, #16181d) 14%, transparent);
  pointer-events: auto;
}
.fx-toast__card.is-in {
  animation: fx-toast-slide-in var(--fx-toast-dur, 320ms) cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
.fx-toast__card.is-out {
  animation: fx-toast-slide-out var(--fx-toast-dur, 320ms) cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.fx-toast__title {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
}
.fx-toast__close {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--fx-ink, #16181d);
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}
.fx-toast__close:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent);
}
.fx-toast__close:focus-visible,
.fx-toast__close:active {
  color: var(--fx-accent, #e5482d);
}
.fx-toast__close:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
@keyframes fx-toast-slide-in {
  from {
    transform: translateX(var(--fx-from-x, 100%));
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}
@keyframes fx-toast-slide-out {
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(var(--fx-from-x, 100%));
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-toast__slot {
    transition: none;
  }
  .fx-toast__card.is-in,
  .fx-toast__card.is-out {
    animation-name: fx-toast-fade;
  }
}
@keyframes fx-toast-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
`;export{e as default};