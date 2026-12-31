var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

export interface FlipSortItem {
  id: string
  name: string
  date: string
}

const props = withDefaults(
  defineProps<{
    /** 列表数据，按姓名正序传入 */
    items: FlipSortItem[]
    /** 每行从旧位置滑到新位置的时长，单位毫秒 */
    duration?: number
    /** 按新顺序逐行启动的延迟，单位毫秒；0 表示同时移动 */
    stagger?: number
    /** 换位缓动曲线，控制起步和落位速度 */
    easing?: string
  }>(),
  { duration: 480, stagger: 24, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
)

const root = ref<HTMLDivElement>()
const rowEls = new Map<string, HTMLLIElement>()
const sortRef = ref<'az' | 'za'>('az')

const sorted = computed(() => (sortRef.value === 'az' ? props.items : [...props.items].reverse()))

let frame = 0
let endTimer = 0

// 只在挂载后读，主题切换时媒体列表变化会重新求值
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function setRowRef(id: string) {
  return (el: unknown) => {
    if (el) rowEls.set(id, el as HTMLLIElement)
    else rowEls.delete(id)
  }
}

function flipTo(next: 'az' | 'za') {
  sortRef.value = next
  if (reduced() || props.items.length < 2) return

  // First：重排前记下每行当前屏幕位置，动画中再点也取的是视觉位置，接得住旧动画
  const oldPos = new Map<string, DOMRect>()
  for (const it of props.items) {
    const el = rowEls.get(it.id)
    if (el) oldPos.set(it.id, el.getBoundingClientRect())
  }

  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    frame = 0
    // 清掉被打断的旧动画，才能量到新布局的真实落点
    for (const el of rowEls.values()) {
      el.style.transitionProperty = 'none'
      el.style.transform = ''
    }
    if (!root.value) return
    void root.value.offsetHeight

    // Invert：把每行先推回旧位置；Last：加过渡后归零，行就滑向新落点
    let span = 0
    const moving: { el: HTMLLIElement; delta: number; step: number }[] = []
    sorted.value.forEach((it, i) => {
      const el = rowEls.get(it.id)
      const old = oldPos.get(it.id)
      if (!el || !old) return
      const now = el.getBoundingClientRect()
      const dy = old.top - now.top
      const dx = old.left - now.left
      if (!dy && !dx) return
      el.style.transform = \`translate(\${dx}px, \${dy}px)\`
      // 走得远的行盖住走得近的，交叉时不互相遮挡
      el.style.zIndex = String(Math.round(Math.hypot(dx, dy)))
      moving.push({ el, delta: dy, step: i * props.stagger })
      span = Math.max(span, Math.abs(dy) + i * props.stagger)
    })
    if (!moving.length) return
    void root.value.offsetHeight

    for (const m of moving) {
      m.el.style.transitionProperty = 'transform'
      m.el.style.transitionDuration = \`\${props.duration}ms\`
      m.el.style.transitionTimingFunction = props.easing
      m.el.style.transitionDelay = \`\${m.step}ms\`
      m.el.style.transform = 'translate(0px, 0px)'
    }

    clearTimeout(endTimer)
    endTimer = window.setTimeout(() => {
      endTimer = 0
      for (const m of moving) {
        // 全部落位后恢复普通文档流；样式留着会让行脱离流、互相叠住
        m.el.style.transitionProperty = ''
        m.el.style.transitionDuration = ''
        m.el.style.transitionTimingFunction = ''
        m.el.style.transitionDelay = ''
        m.el.style.transform = ''
        m.el.style.zIndex = ''
      }
    }, props.duration + span + 60)
  })
}

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  if (endTimer) clearTimeout(endTimer)
})
<\/script>

<template>
  <div ref="root" class="fx-flip">
    <button
      type="button"
      class="fx-flip__head"
      data-fx-target
      :aria-label="sortRef === 'az' ? '切换为按姓名 Z→A' : '切换为按姓名 A→Z'"
      @click="flipTo(sortRef === 'az' ? 'za' : 'az')"
    >
      <span>按姓名 {{ sortRef === 'az' ? 'A→Z' : 'Z→A' }}</span>
      <svg class="fx-flip__arrow" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M7 2v10M3.5 8.5 7 12l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" :transform="sortRef === 'az' ? '' : 'rotate(180 7 7)'" />
      </svg>
    </button>
    <ul class="fx-flip__list">
      <li v-for="it in sorted" :key="it.id" :ref="setRowRef(it.id)" class="fx-flip__row">
        <span class="fx-flip__name">{{ it.name }}</span>
        <span class="fx-flip__date">{{ it.date }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.fx-flip {
  max-width: 100%;
  color: var(--fx-ink, #16181d);
}
.fx-flip__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 2px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.fx-flip__head:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
  border-radius: 4px;
}
.fx-flip__arrow {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.fx-flip__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}
.fx-flip__row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  /* 滑动时行要盖住下面的行，底色必须不透明 */
  background: var(--fx-surface, #fff);
  font-size: 14px;
}
.fx-flip__name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.fx-flip__date {
  flex-shrink: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-variant-numeric: tabular-nums;
}
@media (prefers-reduced-motion: reduce) {
  .fx-flip__row {
    transition: none !important;
  }
}
</style>
`;export{e as default};