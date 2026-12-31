<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import NumberRoll from '../../src/effects/number-roll/NumberRoll.vue'
import { frames, freeze, thaw } from '../freeze'
import { effects, loadDemo, type Effect } from '../registry'
import { shelf, shelfHash } from '../shelf'
import { createSwipe } from '../swipe'
import { reducedMotion } from '../useScrub'
import EffectCard from './EffectCard.vue'

const SIZE = 6
const categories = [...new Set(effects.map((e) => e.category))]
  .map((name) => ({ name, count: effects.filter((e) => e.category === name).length }))
  .sort((a, b) => b.count - a.count)

const found = computed(() => {
  const q = shelf.query.trim().toLowerCase()
  return effects.filter(
    (e) =>
      (!shelf.category || e.category === shelf.category) &&
      (!q || `${e.title} ${e.name} ${e.slug} ${e.summary} ${e.vibe?.term ?? ''}`.toLowerCase().includes(q)),
  )
})
const pages = computed(() => Math.max(1, Math.ceil(found.value.length / SIZE)))
const page = computed(() => Math.min(shelf.page, pages.value))
const shown = computed(() => found.value.slice((page.value - 1) * SIZE, page.value * SIZE))

const back = ref(false)
const root = ref<HTMLElement>()
// 有没有真翻过去要说出去：横扫到头的那一下没翻页，不算「刚翻过页」，
// 不然紧跟着的一次正常点击会被白吞掉
function go(to: number) {
  if (to < 1 || to > pages.value || to === page.value) return false
  back.value = to < page.value
  shelf.page = to
  // 单列排版时翻完页要回到第一张
  if (root.value!.clientWidth < 700) root.value!.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
  return true
}
function pick(name: string) {
  back.value = false
  shelf.category = name
  shelf.page = 1
}
function clear() {
  shelf.query = ''
  pick('')
}
watch(() => shelf.query, () => (shelf.page = 1))
watch(shelfHash, (h) => history.replaceState(history.state, '', h))

// 翻页：新的一页先在背面备好，再和旧的一页像同一块牌子的两面那样接着翻，中间不停
const sheetKey = computed(() => `${shelf.category}-${page.value}`)
const old = shallowRef<{ key: string; items: Effect[] } | null>(null)
const oldEl = ref<HTMLElement>()
const newEl = ref<HTMLElement>()
let turn = 0
let running: Animation[] = []
const load = (list: Effect[]) => Promise.all(list.map((e) => loadDemo(e.slug)!()))

function settle() {
  running.forEach((a) => a.cancel())
  running = []
  old.value = null
  thaw()
}
let last = { key: sheetKey.value, items: shown.value }
watch([sheetKey, shown], async ([key, items]) => {
  const from = last
  last = { key, items }
  if (key === from.key) return
  settle()
  const mine = ++turn
  if (reducedMotion() || !turned.value || !from.items.length || !items.length) return
  old.value = from
  await nextTick()
  if (mine !== turn) return
  const side = back.value ? -1 : 1
  const face = (deg: number) => `perspective(1400px) rotateY(${deg}deg)`
  const cards = (el?: HTMLElement) => [...(el?.children ?? [])] as HTMLElement[]
  // 先把新的一页藏好
  running = cards(newEl.value).map((el) => el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'both' }))
  await Promise.race([load(items), new Promise((r) => setTimeout(r, 400))])
  await frames(3) // 让新示例画出第一眼的样子，再一起定格
  if (mine !== turn) return
  freeze()
  await frames(1)
  if (mine !== turn) return
  // 正反两面用同一条曲线转半圈，转过侧面时速度是连着的，不会顿一下。
  // 正好侧对着人的那一刻换面；backface-visibility 对里面还有立体变换的卡片不管用，所以自己藏
  const spin = (el: HTMLElement, i: number, from: number, to: number, show: [number, number]) => {
    const middle = face((from + to) / 2)
    return el.animate(
      [
        { transform: face(from), opacity: show[0] },
        { transform: middle, opacity: show[0], offset: 0.5 },
        { transform: middle, opacity: show[1], offset: 0.5 },
        { transform: face(to), opacity: show[1] },
      ],
      { duration: 760, delay: ((i % 3) + Math.floor(i / 3) * 0.6) * 60, easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)', fill: 'both' },
    )
  }
  const front = cards(oldEl.value).map((el, i) => spin(el, i, 0, -180 * side, [1, 0]))
  const next = cards(newEl.value).map((el, i) => spin(el, i, 180 * side, 0, [0, 1]))
  running.push(...front, ...next)
  await Promise.all(next.map((a) => a.finished)).catch(() => {})
  if (mine === turn) settle()
}, { flush: 'pre' })

// 闲下来先把前后两页的示例取好
let idle = 0
watch(page, (p) => {
  clearTimeout(idle)
  idle = window.setTimeout(() => void load(found.value.slice(Math.max(0, p - 2) * SIZE, (p + 1) * SIZE)).catch(() => {}), 600)
}, { immediate: true })

function onKey(e: KeyboardEvent) {
  const el = e.target as HTMLElement
  if (e.metaKey || e.ctrlKey || e.altKey || el.closest('input, textarea, .stage')) return
  const box = root.value!.getBoundingClientRect()
  if (box.top > innerHeight / 2 || box.bottom < innerHeight / 2) return
  if (e.key === 'ArrowRight') go(page.value + 1)
  if (e.key === 'ArrowLeft') go(page.value - 1)
}

// 手机上横扫一下就是翻页。上下滚动归浏览器（.view 上写了 touch-action: pan-y），
// 按在要手指拖的示例上也不掺和（EffectCard 给那种台子打了 data-grab）
const swipe = createSwipe((dir) => go(page.value + dir))
const spot = (e: PointerEvent) => ({ id: e.pointerId, type: e.pointerType, x: e.clientX, y: e.clientY, t: e.timeStamp })
function onDown(e: PointerEvent) {
  swipe.start(spot(e), !!(e.target as HTMLElement).closest('[data-grab]'))
}
// 手指挪到外面才抬起的情况不少，所以抬起和取消收在 window 上
function onUp(e: PointerEvent) {
  swipe.end(spot(e))
}
function onCancel(e: PointerEvent) {
  swipe.cancel(e.pointerId)
}
// 翻完页手指一抬，浏览器还补一次 click，会把卡片链接点开
function onSwipeClick(e: MouseEvent) {
  if (!swipe.justSwiped(e.timeStamp)) return
  e.preventDefault()
  e.stopPropagation()
}

// 头一次滚到货架时，六张牌一起翻过来；看完详情回来就不再播
const turned = ref(shelf.revealed || reducedMotion())
let io: IntersectionObserver | undefined
const grid = ref<HTMLElement>()
onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onCancel)
  if (turned.value) return
  io = new IntersectionObserver(([e]) => {
    if (!e!.isIntersecting) return
    turned.value = shelf.revealed = true
    io!.disconnect()
  }, { threshold: 0.15 })
  io.observe(grid.value!)
})
onBeforeUnmount(() => {
  io?.disconnect()
  clearTimeout(idle)
  turn++
  settle()
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('pointerup', onUp)
  window.removeEventListener('pointercancel', onCancel)
})
</script>

<template>
  <section ref="root" class="shelf" :class="{ back }">
    <div class="tools">
      <label class="search">
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="m13.5 13.5 3.5 3.5" /></svg>
        <input v-model="shelf.query" type="search" placeholder="磁吸、玻璃" aria-label="搜索效果" />
      </label>
      <div class="chips">
        <button type="button" :aria-pressed="!shelf.category" @click="pick('')">全部 <small>{{ effects.length }}</small></button>
        <button v-for="c in categories" :key="c.name" type="button" :aria-pressed="shelf.category === c.name" @click="pick(c.name)">
          {{ c.name }} <small>{{ c.count }}</small>
        </button>
      </div>
    </div>

    <div ref="grid" class="view" @pointerdown="onDown" @click.capture="onSwipeClick">
      <ul v-if="shown.length" ref="newEl" :key="sheetKey" class="grid" :class="{ waiting: !turned, flipping: old }">
        <EffectCard v-for="(e, i) in shown" :key="e.slug" :effect="e" :style="{ '--n': (i % 3) + Math.floor(i / 3) * 0.6 }" />
      </ul>
      <div v-else class="none">
        <p>没有匹配的效果</p>
        <button type="button" @click="clear">看全部</button>
      </div>
      <ul v-if="old" ref="oldEl" :key="`old-${old.key}`" class="grid flipping" aria-hidden="true" inert>
        <EffectCard v-for="e in old.items" :key="e.slug" :effect="e" />
      </ul>
    </div>

    <nav v-if="pages > 1" class="pager" aria-label="翻页">
      <button type="button" aria-label="上一页" :disabled="page === 1" @click="go(page - 1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
      </button>
      <span class="num"><NumberRoll :value="page" /> <i>/</i> {{ pages }}</span>
      <button type="button" aria-label="下一页" :disabled="page === pages" @click="go(page + 1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
      </button>
    </nav>
  </section>
</template>

<style scoped>
.shelf {
  scroll-margin-top: 88px;
}
.tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 32px;
  margin-bottom: 48px;
}
svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.search {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 260px;
  height: 48px;
  padding: 0 18px;
  border-radius: 999px;
  background: var(--fill);
  transition: width 0.6s var(--ease-out), background 0.18s var(--ease-out), box-shadow 0.18s;
}
.search:hover {
  background: var(--fill-2);
}
.search:focus-within {
  width: 340px;
  box-shadow: 0 0 0 2px var(--fx-accent);
}
input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: none;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.chips button {
  min-height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: none;
  cursor: pointer;
  transition: background 0.18s var(--ease-out), color 0.2s, transform 0.5s var(--ease-spring);
}
.chips button:hover {
  background: var(--fill);
}
.chips button:active {
  transform: scale(0.92);
}
.chips button[aria-pressed='true'] {
  background: var(--fx-ink);
  color: var(--page);
}
small {
  margin-left: 2px;
  opacity: 0.6;
}
.view {
  min-height: 480px;
  touch-action: pan-y pinch-zoom; /* 上下滚和双指放大还给浏览器，左右滑归翻页手势 */
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
  gap: 32px;
  margin: 0;
  padding: 0;
  list-style: none;
}
/* 新旧两页叠在同一处；翻的时候里面的示例先别动，省得每帧重画 */
.view {
  display: grid;
}
.view > * {
  grid-area: 1 / 1;
  align-self: start;
  min-width: 0;
}
.flipping > li :deep(*),
.flipping > li :deep(*)::before,
.flipping > li :deep(*)::after {
  animation-play-state: paused !important;
}
.grid:not(.flipping) > li {
  transition: transform 1s var(--ease-out) calc(var(--n) * 110ms);
}
.grid.waiting > li {
  transform: perspective(1400px) translateY(60px) rotateX(-80deg);
}
.pager {
  position: sticky;
  z-index: 5;
  bottom: 24px;
  display: flex;
  align-items: center;
  gap: 8px;
  width: max-content;
  margin: 56px auto 0;
  padding: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, color-mix(in srgb, var(--fx-ink) 14%, var(--page)) 78%, transparent);
  backdrop-filter: blur(16px);
}
.pager button {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 50%;
  background: none;
  cursor: pointer;
  transition: background 0.18s var(--ease-out), color 0.2s, transform 0.5s var(--ease-spring);
}
.pager button:hover:not(:disabled) {
  background: var(--fx-ink);
  color: var(--page);
}
.pager button:active:not(:disabled) {
  transform: scale(0.86);
}
.pager button:disabled {
  opacity: 0.3;
  cursor: default;
}
.num {
  min-width: 64px;
  font-size: 18px;
  font-weight: 600;
  text-align: center;
}
.num i {
  color: var(--muted);
  font-style: normal;
}
.none {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 16px;
  min-height: 480px;
}
.none p {
  margin: 0;
  font-size: 22px;
}
.none button {
  min-height: 44px;
  padding: 0 24px;
  border: 0;
  border-radius: 999px;
  background: var(--fx-ink);
  color: var(--page);
  cursor: pointer;
}
@media (max-width: 720px) {
  .tools {
    margin-bottom: 32px;
  }
  .search,
  .search:focus-within {
    width: 100%;
  }
  .chips {
    flex-wrap: nowrap;
    margin: 0 -24px;
    padding: 0 24px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .chips button {
    flex: none;
  }
  .grid {
    gap: 24px;
  }
  .pager {
    position: static;
    margin-top: 32px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .grid > li {
    transition: none !important;
    transform: none !important;
  }
}
</style>
