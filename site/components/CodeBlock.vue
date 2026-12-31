<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = defineProps<{ code: string; label: string }>()
const state = ref('复制')
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText(props.code)
    state.value = '已复制'
  } catch {
    state.value = '复制失败，请手动选中'
  }
  clearTimeout(timer)
  timer = setTimeout(() => (state.value = '复制'), 1600)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <figure>
    <figcaption>
      <span>{{ label }}</span>
      <button type="button" @click="copy">{{ state }}</button>
    </figcaption>
    <pre tabindex="0"><code>{{ code.trim() }}</code></pre>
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
</style>
