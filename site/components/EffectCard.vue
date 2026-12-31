<script setup lang="ts">
import { triggerText, type Effect } from '../registry'
import { useCopy } from '../useCopy'
import LiveStage from './LiveStage.vue'

defineProps<{ effect: Effect }>()
const { label, copy } = useCopy('复制描述词')
</script>

<template>
  <li class="item">
    <LiveStage :slug="effect.slug" class="stage" />
    <a :href="`#/e/${effect.slug}`" class="label">
      <strong>{{ effect.title }}</strong>
      <span class="how">{{ triggerText[effect.trigger] }}</span>
      <span class="sum">{{ effect.summary }}</span>
    </a>
    <div v-if="effect.vibe" class="vibe">
      <span class="term">{{ effect.vibe.term }}</span>
      <button type="button" @click="copy(effect.vibe.prompt)">{{ label }}</button>
    </div>
  </li>
</template>

<style scoped>
.item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border-radius: 12px;
  background: var(--fx-surface);
}
.stage {
  height: 320px;
}
.label {
  display: grid;
  flex: 1;
  grid-template-columns: 1fr auto;
  align-content: start;
  gap: 2px 12px;
  padding: 12px 16px;
  border-top: 1px solid var(--fx-line);
  text-decoration: none;
}
.label:hover strong {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.how,
.sum {
  color: var(--muted);
  font-size: 13px;
}
.sum {
  grid-column: 1 / -1;
}
.vibe {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 16px 12px;
  font-size: 13px;
}
.term {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
button {
  flex: none;
  padding: 3px 10px;
  border: 1px solid var(--fx-line);
  border-radius: 6px;
  background: none;
  cursor: pointer;
}
button:hover {
  border-color: var(--fx-ink);
}
</style>
