var e=`<script setup lang="ts">
import { ref } from 'vue'
import GaugeNeedle from './GaugeNeedle.vue'

const gauge = ref<InstanceType<typeof GaugeNeedle>>()
<\/script>

<template>
  <div class="demo">
    <GaugeNeedle ref="gauge" :values="[68, 91, 24]" :min="0" :max="100" />
    <button type="button" data-fx-target @click="gauge?.next()">下一读数</button>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
}
button {
  padding: 8px 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
  transition: background-color 0.2s ease;
}
button:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff));
}
button:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};