<script setup lang="ts">
import { computed, ref } from 'vue'
import { effects, triggerText } from '../registry'
import LiveStage from './LiveStage.vue'

const query = ref('')
const category = ref('')
const categories = [...new Set(effects.map((e) => e.category))]
  .map((name) => ({ name, count: effects.filter((e) => e.category === name).length }))
  .sort((a, b) => b.count - a.count)

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return effects.filter(
    (e) =>
      (!category.value || e.category === category.value) &&
      (!q || `${e.title} ${e.name} ${e.slug} ${e.summary}`.toLowerCase().includes(q)),
  )
})
</script>

<template>
  <div class="tools">
    <input v-model="query" type="search" placeholder="搜名字或描述" aria-label="搜索效果" />
    <button type="button" :aria-pressed="!category" @click="category = ''">全部</button>
    <button
      v-for="c in categories"
      :key="c.name"
      type="button"
      :aria-pressed="category === c.name"
      @click="category = c.name"
    >
      {{ c.name }} <small>{{ c.count }}</small>
    </button>
  </div>

  <ul v-if="shown.length" class="grid">
    <li v-for="e in shown" :key="e.slug" class="item">
      <LiveStage :slug="e.slug" class="stage" />
      <a :href="`#/e/${e.slug}`" class="label">
        <strong>{{ e.title }}</strong>
        <span class="how">{{ triggerText[e.trigger] }}</span>
        <span class="sum">{{ e.summary }}</span>
      </a>
    </li>
  </ul>
  <p v-else class="none">没有匹配的效果，换个词或点「全部」。</p>
</template>

<style scoped>
.tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
}
input {
  width: 220px;
  padding: 6px 12px;
  border: 1px solid var(--fx-line);
  border-radius: 6px;
  background: var(--fx-surface);
}
button {
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: none;
  cursor: pointer;
}
button:hover {
  border-color: var(--fx-line);
}
button[aria-pressed='true'] {
  background: var(--fx-ink);
  color: var(--fx-surface);
}
small {
  opacity: 0.6;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border-radius: 12px;
  background: var(--fx-surface);
}
.stage {
  height: 240px;
}
.label {
  display: grid;
  flex: 1;
  grid-template-columns: 1fr auto;
  align-content: start;
  gap: 2px 12px;
  padding: 12px 16px 14px;
  border-top: 1px solid var(--fx-line);
  text-decoration: none;
}
.label:hover strong {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.how,
.sum,
.none {
  color: var(--muted);
  font-size: 13px;
}
.sum {
  grid-column: 1 / -1;
}
</style>
