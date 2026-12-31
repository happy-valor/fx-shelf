var e=`<script setup lang="ts">
import KineticWord from './KineticWord.vue'
<\/script>

<template>
  <h1 class="demo-title">
    本月新增<KineticWord data-fx-target />
  </h1>
</template>

<style scoped>
.demo-title {
  display: flex;
  align-items: baseline;
  justify-content: center;
  max-width: 100%;
  margin: 0;
  font-size: clamp(28px, 9vw, 44px);
  font-weight: 700;
  color: var(--fx-ink, #16181d);
  white-space: nowrap;
}
.demo-title > :deep(.fx-kw) {
  margin-left: 0.18em;
}
</style>
`;export{e as default};