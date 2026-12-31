<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watchEffect } from 'vue'
import BareStage from './components/BareStage.vue'
import EffectDetail from './components/EffectDetail.vue'
import EffectList from './components/EffectList.vue'
import { effects } from './registry'

const hash = ref(location.hash)
const onHash = () => {
  hash.value = location.hash
  window.scrollTo(0, 0)
}
window.addEventListener('hashchange', onHash)
onBeforeUnmount(() => window.removeEventListener('hashchange', onHash))

const route = computed(() => {
  const [view = '', slug = ''] = hash.value.replace(/^#\/?/, '').split('/')
  return { view, slug }
})
const current = computed(() => effects.find((e) => e.slug === route.value.slug))

const stored = localStorage.getItem('fx-theme')
const dark = ref(stored ? stored === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches)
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
    <header class="top">
      <a href="#/" class="brand">动效货架</a>
      <span class="count">{{ effects.length }} 个效果</span>
      <button type="button" class="theme" @click="toggleTheme">{{ dark ? '浅色' : '深色' }}</button>
    </header>
    <main>
      <EffectDetail v-if="route.view === 'e' && current" :key="current.slug" :effect="current" />
      <EffectList v-else />
    </main>
  </template>
</template>

<style scoped>
.top {
  display: flex;
  align-items: baseline;
  gap: 12px;
  max-width: 1280px;
  margin: 0 auto;
  padding: 24px 24px 0;
}
.brand {
  font-size: 22px;
  font-weight: 700;
  text-decoration: none;
}
.count {
  color: var(--muted);
}
.theme {
  margin-left: auto;
  padding: 4px 12px;
  border: 1px solid var(--fx-line);
  border-radius: 6px;
  background: var(--fx-surface);
  cursor: pointer;
}
main {
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px 24px 64px;
}
</style>
