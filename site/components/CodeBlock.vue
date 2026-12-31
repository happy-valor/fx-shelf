<script setup lang="ts">
import CopyButton from './CopyButton.vue'

defineProps<{ code: string; label: string; wrap?: boolean }>()
</script>

<template>
  <figure>
    <figcaption>
      <span>{{ label }}</span>
      <CopyButton :text="code" />
    </figcaption>
    <pre tabindex="0" :class="{ wrap }"><code>{{ code.trim() }}</code></pre>
  </figure>
</template>

<style scoped>
figure {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  border-radius: 16px;
  background: var(--fx-surface);
}
figcaption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px 10px 20px;
  border-bottom: 1px solid var(--fx-line);
  color: var(--muted);
  font-size: 13px;
}
pre {
  max-height: 480px;
  margin: 0;
  padding: 20px;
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
