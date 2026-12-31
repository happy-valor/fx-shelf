var e=`<script setup lang="ts">
import CircularProgress from './CircularProgress.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__label">本月配额</p>
    <CircularProgress data-fx-target />
    <p class="demo__hint">点击切换</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
  max-width: 100%;
}
.demo__label {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-size: 13px;
}
.demo__hint {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 12px;
}
</style>
`;export{e as default};