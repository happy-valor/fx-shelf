<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import NumberRoll from '../../src/effects/number-roll/NumberRoll.vue'
import { effects } from '../registry'
import { shelf, shelfHash } from '../shelf'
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
function go(to: number) {
  if (to < 1 || to > pages.value || to === page.value) return
  back.value = to < page.value
  shelf.page = to
  // 单列排版时翻完页要回到第一张
  if (root.value!.clientWidth < 700) root.value!.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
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

function onKey(e: KeyboardEvent) {
  const el = e.target as HTMLElement
  if (e.metaKey || e.ctrlKey || e.altKey || el.closest('input, textarea, .stage')) return
  const box = root.value!.getBoundingClientRect()
  if (box.top > innerHeight / 2 || box.bottom < innerHeight / 2) return
  if (e.key === 'ArrowRight') go(page.value + 1)
  if (e.key === 'ArrowLeft') go(page.value - 1)
}

// 头一次滚到货架时，六张牌一起翻过来；看完详情回来就不再播
const turned = ref(shelf.revealed || reducedMotion())
let io: IntersectionObserver | undefined
const grid = ref<HTMLElement>()
onMounted(() => {
  window.addEventListener('keydown', onKey)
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
  window.removeEventListener('keydown', onKey)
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

    <div ref="grid" class="view">
      <Transition name="flip" mode="out-in" :duration="{ enter: 1000, leave: 400 }">
        <ul v-if="shown.length" :key="`${shelf.category}-${page}`" class="grid" :class="{ waiting: !turned }">
          <EffectCard v-for="(e, i) in shown" :key="e.slug" :effect="e" :style="{ '--n': (i % 3) + Math.floor(i / 3) * 0.6 }" />
        </ul>
        <div v-else class="none">
          <p>没有匹配的效果</p>
          <button type="button" @click="clear">看全部</button>
        </div>
      </Transition>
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
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
  gap: 32px;
  margin: 0;
  padding: 0;
  list-style: none;
}
/* 翻牌：旧的一页先慢后快翻到侧面，新的一页先快后慢翻正，按列错开 */
.grid > li {
  --turn: 92deg;
  transform: perspective(1400px);
}
.back .grid > li {
  --turn: -92deg;
}
.flip-leave-active > li {
  transition: transform 0.24s var(--ease-in) calc(var(--n) * 55ms);
}
.flip-enter-active > li {
  transition: transform 0.72s var(--ease-out) calc(var(--n) * 70ms);
}
.flip-leave-to > li {
  transform: perspective(1400px) rotateY(calc(var(--turn) * -1));
}
.flip-enter-from > li {
  transform: perspective(1400px) rotateY(var(--turn));
}
.grid > li {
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
