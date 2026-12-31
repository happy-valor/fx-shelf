var e=`<script setup lang="ts">
import DonutSegments from './DonutSegments.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <DonutSegments data-fx-target class="ring" />
    <p class="hint">悬停查看来源占比</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
}
.ring {
  width: min(200px, 90vw);
}
.hint {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 13px;
}
</style>
`;export{e as default};