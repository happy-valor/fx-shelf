var e=`<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

type FeedRow = { id: number }
type Skeleton = { id: number; fading: boolean; top: number; el: HTMLElement | null }
type Status = 'idle' | 'loading' | 'failed' | 'done'

const props = withDefaults(
  defineProps<{
    /** 每次自动加载的真实内容条数 */
    batchSize?: number
    /** 底部哨兵进入视口达到该比例时触发加载 */
    threshold?: number
    /** 加载时显示的骨架行数 */
    skeletonCount?: number
    /** 真实内容替换骨架的动画时长，单位毫秒 */
    transitionDuration?: number
  }>(),
  { batchSize: 6, threshold: 0.2, skeletonCount: 3, transitionDuration: 420 },
)

// 自带取数演示：共 4 批，用完后哨兵消失、不再触发；第 4 批首次故意失败一次，验证重试路径
const TOTAL_BATCHES = 4
const LOAD_DELAY = 400
const FAIL_AT = 3

const scroller = ref<HTMLElement>()
const sentinel = ref<HTMLElement>()
const rows = ref<FeedRow[]>([])
const skeletons = ref<Skeleton[]>([])
const status = ref<Status>('idle')
const firstFresh = ref(0) // 本批内容的首行下标，此后的行逐个错开入场
let batchIndex = 0
let failedOnce = false
let loading = false // 加载期间锁住触发，哨兵反复进出不会重复插同一批骨架
let observer: IntersectionObserver | null = null
const timers = new Set<ReturnType<typeof setTimeout>>()

function later(fn: () => void, ms: number) {
  const id = setTimeout(() => {
    timers.delete(id)
    fn()
  }, ms)
  timers.add(id)
}
function loadPage(): Promise<FeedRow[]> {
  return new Promise((resolve, reject) => {
    later(() => {
      if (batchIndex >= TOTAL_BATCHES) resolve([]) // 空数组表示没有更多数据
      else if (batchIndex === FAIL_AT && !failedOnce) {
        failedOnce = true
        reject(new Error('load failed'))
      } else resolve(Array.from({ length: props.batchSize }, (_, i) => ({ id: batchIndex * props.batchSize + i + 1 })))
    }, LOAD_DELAY)
  })
}

function setSkEl(s: Skeleton, el: unknown) {
  s.el = el instanceof HTMLElement ? el : null
}
function replace(batch: FeedRow[]) {
  firstFresh.value = rows.value.length
  const sk = skeletons.value
  // 淡出中的骨架先记下原位再转绝对定位：同 min-height 的真实行顶上流内位置，
  // 骨架盖在上面交叉淡出，替换时列表总高度不变、不跳版
  for (const s of sk) s.top = s.el?.offsetTop ?? 0
  rows.value.push(...batch)
  if (!sk.length) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    skeletons.value = []
    return
  }
  for (const s of sk) s.fading = true
  later(() => {
    skeletons.value = skeletons.value.filter((x) => !sk.includes(x))
  }, 180)
}

async function load() {
  if (loading || status.value === 'done') return
  loading = true
  status.value = 'loading'
  skeletons.value = Array.from({ length: props.skeletonCount }, (_, i) => ({ id: i, fading: false, top: 0, el: null }))
  try {
    const batch = await loadPage()
    if (!batch.length) {
      status.value = 'done'
      skeletons.value = []
    } else {
      batchIndex += 1
      replace(batch)
      status.value = 'idle'
    }
  } catch {
    status.value = 'failed' // 失败行本身就是按钮，点击重新触发
    skeletons.value = []
  } finally {
    loading = false
    void nextTick(attach) // 列表高度变了，重新观察新末尾的哨兵
  }
}

function attach() {
  if (!observer) return
  observer.disconnect() // 断开再观察：哨兵若仍可见会重新收到一次回调
  if (sentinel.value) observer.observe(sentinel.value)
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => entries.some((e) => e.intersectionRatio >= props.threshold) && load(),
    { root: scroller.value, threshold: [0, props.threshold] },
  )
  attach()
  void load() // 初始为空先加载一批，列表不会空白
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  timers.forEach(clearTimeout)
  timers.clear()
})
<\/script>
<template>
  <div ref="scroller" class="fx-feed" data-fx-target tabindex="0" role="region" aria-label="滚动加载列表">
    <ul class="fx-feed__list">
      <li
        v-for="(row, i) in rows"
        :key="row.id"
        class="fx-feed__row"
        :class="{ 'fx-feed__row--enter': i >= firstFresh }"
        :style="i >= firstFresh ? { animationDuration: \`\${transitionDuration}ms\`, animationDelay: \`\${(i - firstFresh) * 40}ms\` } : undefined"
      >
        <slot :row="row">内容 {{ row.id }}</slot>
      </li>
      <li
        v-for="s in skeletons"
        :key="\`sk\${s.id}\`"
        :ref="(el) => setSkEl(s, el)"
        class="fx-feed__row fx-feed__skeleton"
        :class="{ 'fx-feed__skeleton--fade': s.fading }"
        :style="s.fading ? { top: \`\${s.top}px\` } : undefined"
        aria-hidden="true"
      >
        <span class="fx-feed__bar" />
      </li>
      <li v-if="status === 'failed'" class="fx-feed__row">
        <button type="button" class="fx-feed__retry" @click="load">加载失败，点击重试</button>
      </li>
    </ul>
    <div v-if="status !== 'done'" ref="sentinel" class="fx-feed__sentinel" aria-hidden="true" />
  </div>
</template>

<style scoped>
.fx-feed {
  max-width: 100%;
  max-height: 320px;
  overflow-y: auto;
  overscroll-behavior: contain;
  color: var(--fx-ink, #16181d);
}
.fx-feed:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-feed__list {
  position: relative; /* 淡出骨架绝对定位的参照 */
  margin: 0;
  padding: 0;
  list-style: none;
}
.fx-feed__row {
  min-height: 32px; /* 骨架行与真实行同高，替换时不跳版 */
  display: flex;
  align-items: center;
  box-sizing: border-box;
  padding: 6px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 60%, transparent);
  font-size: 13px;
  line-height: 1.35;
}
.fx-feed__row--enter {
  animation: fx-feed-up both;
  animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes fx-feed-up {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.fx-feed__skeleton {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
}
.fx-feed__skeleton--fade {
  position: absolute;
  left: 0;
  right: 0;
  animation: fx-feed-out 180ms both;
}
@keyframes fx-feed-out {
  to {
    opacity: 0;
  }
}
.fx-feed__bar {
  position: relative;
  width: 100%;
  height: 10px;
  overflow: hidden;
  border-radius: 5px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 10%, var(--fx-surface, #fff));
}
.fx-feed__bar::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--fx-ink, #16181d) 14%, transparent), transparent);
  animation: fx-feed-sheen 1200ms linear infinite;
}
@keyframes fx-feed-sheen {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
}
.fx-feed__retry {
  border: 0;
  padding: 0;
  background: none;
  color: var(--fx-accent, #e5482d);
  font: inherit;
  cursor: pointer;
}
.fx-feed__retry:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-feed__sentinel {
  height: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-feed__row--enter,
  .fx-feed__skeleton--fade {
    animation: none;
  }
  .fx-feed__bar::after {
    animation: none;
  }
}
</style>
`;export{e as default};