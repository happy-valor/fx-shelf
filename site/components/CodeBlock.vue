<script setup lang="ts">
import { useCopy } from '../useCopy'

defineProps<{ code: string; label: string; wrap?: boolean }>()
const { label: state, copy } = useCopy('复制')
</script>

<template>
  <figure>
    <figcaption>
      <span>{{ label }}</span>
      <button type="button" @click="copy(code)">{{ state }}</button>
    </figcaption>
    <pre tabindex="0" :class="{ wrap }"><code>{{ code.trim() }}</code></pre>
  </figure>
</template>

<style scoped>
figure {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  border-radius: 10px;
  background: var(--fx-surface);
}
figcaption {
  display: flex;
  justify-content: space-between;
  padding: 8px 14px;
  border-bottom: 1px solid var(--fx-line);
  color: var(--muted);
  font-size: 13px;
}
button {
  border: 0;
  background: none;
  color: var(--fx-ink);
  cursor: pointer;
}
pre {
  max-height: 480px;
  margin: 0;
  padding: 14px;
  overflow: auto;
}
.wrap {
  font: inherit;
  white-space: pre-wrap;
}
.wrap code {
  font: inherit;
}
</style>
