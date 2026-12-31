var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface Item { title: string; time?: string; description?: string }

const props = withDefaults(
  defineProps<{
    /** 时间线节点数组，每项包含标题、时间和可选说明 */ items?: Item[]
    /** 节点中心越过视口高度该比例时点亮，范围 0.2 到 0.9 */ nodeThreshold?: number
    /** 向上滚动时是否回退；forward 只前进不回退 */ drawMode?: 'forward' | 'bidirectional'
    /** 主线粗细，单位 px */ lineWidth?: number
    /** 节点点亮过渡时长，单位 ms */ nodeDuration?: number
  }>(),
  { items: () => [], nodeThreshold: 0.62, drawMode: 'bidirectional', lineWidth: 2, nodeDuration: 260 },
)

const root = ref<HTMLDivElement>()
const rail = ref<SVGLineElement>()
// 挂载首帧禁掉过渡：已越过的节点直接点亮，不补入场动画
const settled = ref(false)
const lit = ref<boolean[]>([])
const ringScale = ref(1)

const dots: Record<number, HTMLElement> = {}
function setDot(i: number, el: unknown) {
  if (el) dots[i] = el as HTMLElement
  else delete dots[i]
}
let scroller: HTMLElement | Window = window
let ro: ResizeObserver | null = null
let raf = 0
// forward 模式下记住最远到达的绘制线位置（相对时间线顶部）
let maxRel = 0

// 时间线可能放在固定高度的卡片里，也可能直接铺在页面上，两种情况绘制线基准不同
function findScroller(el: HTMLElement | null): HTMLElement | Window {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) return n
  }
  return window
}

function update() {
  const el = root.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const total = Math.max(el.offsetHeight, 1)
  const isWin = scroller === window
  const viewTop = isWin ? 0 : (scroller as HTMLElement).getBoundingClientRect().top
  const viewH = isWin ? window.innerHeight : (scroller as HTMLElement).clientHeight
  const threshold = Math.min(0.9, Math.max(0.2, props.nodeThreshold))
  const rel = viewTop + viewH * threshold - rect.top

  const centers = props.items.map((_, i) => { const d = dots[i]; if (!d) return Infinity; const b = d.getBoundingClientRect(); return b.top - rect.top + b.height / 2 })
  // 外环最大半径收缩到最近间距的一半，间距过小时不互相压住
  let minGap = Infinity
  for (let i = 1; i < centers.length; i++) minGap = Math.min(minGap, centers[i]! - centers[i - 1]!)
  ringScale.value = minGap === Infinity ? 1 : Math.min(1, minGap / 24)

  maxRel = props.drawMode === 'forward' ? Math.max(maxRel, rel) : rel
  const prog = Math.min(1, Math.max(0, maxRel / total))
  lit.value = props.items.map((_, i) => centers[i]! <= maxRel)
  if (rail.value) {
    rail.value.style.strokeDasharray = \`\${total}\`
    rail.value.style.strokeDashoffset = \`\${total * (1 - prog)}\`
  }
}

// 滚动位置实时对应绘制进度，一帧只算一次
function onScroll() {
  if (raf) return
  raf = requestAnimationFrame(() => { raf = 0; update() })
}

onMounted(() => {
  scroller = findScroller(root.value!.parentElement)
  scroller.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  update()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    settled.value = true
  } else {
    raf = requestAnimationFrame(() => { raf = 0; settled.value = true })
  }
  // items 增删、容器宽度变化都会改高度，重测后按当前绘制线重算
  ro = new ResizeObserver(() => update())
  ro.observe(root.value!)
})

watch(() => [props.items, props.nodeThreshold, props.drawMode], update)

onBeforeUnmount(() => {
  scroller.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  ro?.disconnect()
  cancelAnimationFrame(raf)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-sdl"
    :class="{ 'fx-sdl--static': !settled }"
    :style="{ '--fx-sdl-dur': \`\${nodeDuration}ms\`, '--fx-sdl-lw': \`\${lineWidth}px\`, '--fx-sdl-ring': ringScale }"
  >
    <svg class="fx-sdl__rail" aria-hidden="true">
      <line class="fx-sdl__base" x1="9" y1="0" x2="9" y2="100%" />
      <line ref="rail" class="fx-sdl__prog" x1="9" y1="0" x2="9" y2="100%" />
    </svg>
    <ol class="fx-sdl__list">
      <li v-for="(item, i) in items" :key="i" class="fx-sdl__item" :class="{ 'is-lit': lit[i] }">
        <span :ref="(el) => setDot(i, el)" class="fx-sdl__dot" aria-hidden="true"><i class="fx-sdl__ring"></i></span>
        <div class="fx-sdl__body">
          <p class="fx-sdl__title">
            {{ item.title }}
            <span v-if="item.time" class="fx-sdl__time">{{ item.time }}</span>
          </p>
          <p v-if="item.description" class="fx-sdl__desc">{{ item.description }}</p>
        </div>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.fx-sdl {
  position: relative;
  color: var(--fx-ink, #16181d);
}
.fx-sdl__rail {
  position: absolute;
  left: 0;
  top: 0;
  width: 18px;
  height: 100%;
}
.fx-sdl__base {
  stroke: var(--fx-line, #d9dce1);
  stroke-width: var(--fx-sdl-lw);
}
.fx-sdl__prog {
  /* 圆头收尾，最后一个节点点亮后线头不断 */
  stroke: var(--fx-accent, #e5482d);
  stroke-width: var(--fx-sdl-lw);
  stroke-linecap: round;
}
.fx-sdl__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 22px;
}
.fx-sdl__item {
  position: relative;
  padding: 26px 0 26px 40px;
}
.fx-sdl__dot {
  position: absolute;
  left: 0;
  top: 26px;
  width: 18px;
  height: 18px;
}
.fx-sdl__dot::before {
  content: '';
  position: absolute;
  inset: 1px;
  box-sizing: border-box;
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  border: 2px solid var(--fx-line, #d9dce1);
  transform: scale(0.5);
  transition: transform var(--fx-sdl-dur) cubic-bezier(0.22, 1, 0.36, 1), background-color var(--fx-sdl-dur) cubic-bezier(0.22, 1, 0.36, 1), border-color var(--fx-sdl-dur) cubic-bezier(0.22, 1, 0.36, 1);
}
.is-lit .fx-sdl__dot::before {
  background: var(--fx-accent, #e5482d);
  border-color: var(--fx-accent, #e5482d);
  transform: scale(1);
}
.fx-sdl__ring {
  position: absolute;
  left: -3px;
  top: -3px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--fx-accent, #e5482d);
  opacity: 0;
  transform: scale(0);
}
.is-lit .fx-sdl__ring {
  animation: fx-sdl-ring var(--fx-sdl-dur) cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes fx-sdl-ring {
  from { opacity: 0.35; transform: scale(0); }
  to { opacity: 0; transform: scale(var(--fx-sdl-ring)); }
}
.fx-sdl__title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.fx-sdl__time {
  margin-left: 8px;
  font-size: 12.5px;
  font-weight: 400;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.fx-sdl__desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-sdl__body {
  opacity: 0.45;
  transform: translateY(8px);
  transition: opacity var(--fx-sdl-dur) cubic-bezier(0.22, 1, 0.36, 1), transform var(--fx-sdl-dur) cubic-bezier(0.22, 1, 0.36, 1);
}
.is-lit .fx-sdl__body {
  opacity: 1;
  transform: none;
}
.fx-sdl--static .fx-sdl__dot::before,
.fx-sdl--static .fx-sdl__body {
  transition: none;
}
.fx-sdl--static .fx-sdl__ring {
  animation: none;
}
@media (prefers-reduced-motion: reduce) {
  .fx-sdl__dot::before {
    transform: none;
    transition-property: background-color, border-color;
  }
  .fx-sdl__body {
    transform: none;
    transition-property: opacity;
  }
  .fx-sdl__ring {
    display: none;
  }
}
</style>
`;export{e as default};