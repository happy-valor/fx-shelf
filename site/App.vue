<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import BareStage from './components/BareStage.vue'
import EffectDetail from './components/EffectDetail.vue'
import EffectList from './components/EffectList.vue'
import HomeHero from './components/HomeHero.vue'
import HomeStory from './components/HomeStory.vue'
import { effects } from './registry'
import { syncFromUrl } from './shelf'
import { reducedMotion } from './useScrub'

const hash = ref(location.hash)
// 看完详情回来，还停在刚才那张卡片的位置
let listY = 0
const slugOf = (h: string) => h.match(/^#\/e\/(.+)$/)?.[1]
const cardStage = (slug?: string) => (slug ? document.querySelector<HTMLElement>(`[data-stage="${slug}"]`) : null)
async function onHash() {
  const from = slugOf(hash.value)
  const to = slugOf(location.hash)
  const swap = async () => {
    hash.value = location.hash
    if (!to) syncFromUrl()
    await nextTick()
    window.scrollTo({ top: from && !to ? listY : 0, behavior: 'instant' })
  }
  if (!from && to) listY = lastY
  if (!document.startViewTransition || reducedMotion() || (!from && !to) || route.value.view === 'bare') return swap()

  // 卡片和详情页的台子用同一个名字，浏览器就会把一个连续地变成另一个
  const card = from ? null : cardStage(to)
  if (card) card.style.viewTransitionName = 'fx-stage'
  let landed: HTMLElement | null = null
  const run = document.startViewTransition(async () => {
    if (card) card.style.viewTransitionName = ''
    await swap()
    landed = to ? null : cardStage(from)
    if (landed) landed.style.viewTransitionName = 'fx-stage'
  })
  run.finished.finally(() => landed && (landed.style.viewTransitionName = ''))
}
let lastY = 0
const bar = ref<HTMLElement>()
const onScroll = () => {
  lastY = scrollY
  bar.value?.style.setProperty('--read', String(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)))
}
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

const list = ref<HTMLElement>()
const browse = () => list.value?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
window.addEventListener('hashchange', onHash)
onBeforeUnmount(() => window.removeEventListener('hashchange', onHash))

const route = computed(() => {
  const [view = '', slug = ''] = hash.value.replace(/^#\/?/, '').replace(/\?.*$/, '').split('/')
  return { view, slug }
})
const current = computed(() => effects.find((e) => e.slug === route.value.slug))

const stored = localStorage.getItem('fx-theme')
const dark = ref(stored ? stored === 'dark' : true)
watchEffect(() => {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
})
function toggleTheme() {
  dark.value = !dark.value
  localStorage.setItem('fx-theme', dark.value ? 'dark' : 'light')
}
</script>

<template>
  <!-- 验收脚本用的空台子：只有组件本身，没有页面其他东西干扰 -->
  <BareStage v-if="route.view === 'bare'" :key="route.slug" :slug="route.slug" />
  <template v-else>
    <header ref="bar" class="top">
      <div class="in">
        <a href="#/" class="brand">动效货架</a>
        <button type="button" class="theme" @click="toggleTheme">{{ dark ? '浅色' : '深色' }}</button>
      </div>
    </header>
    <main v-if="route.view === 'e' && current" class="page">
      <EffectDetail :key="current.slug" :effect="current" />
    </main>
    <main v-else>
      <HomeHero @browse="browse" />
      <HomeStory />
      <div ref="list" class="page"><EffectList /></div>
    </main>
  </template>
</template>

<style scoped>
.top {
  --read: 0;
  position: fixed;
  z-index: 10;
  inset: 0 0 auto;
  background: color-mix(in srgb, var(--page) 70%, transparent);
  backdrop-filter: blur(14px);
  view-transition-name: top;
}
.top::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 2px;
  background: var(--fx-accent);
  transform: scaleX(var(--read));
  transform-origin: left;
}
.in {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 1280px;
  height: 56px;
  margin: 0 auto;
  padding: 0 24px;
}
.brand {
  font-size: 18px;
  font-weight: 700;
  text-decoration: none;
}
.theme {
  min-height: 36px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: var(--fill);
  cursor: pointer;
  transition: background 0.18s var(--ease-out), transform 0.5s var(--ease-spring);
}
.theme:hover {
  background: var(--fill-2);
}
.theme:active {
  transform: scale(0.93);
}
.page {
  max-width: 1280px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 88px 24px 96px;
}
</style>
