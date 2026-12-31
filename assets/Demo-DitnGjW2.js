var e=`<script setup lang="ts">
import SpringDrawerHandle from './SpringDrawerHandle.vue'
<\/script>

<template>
  <SpringDrawerHandle data-fx-target class="demo">
    <strong>草稿已保存</strong>
    <small>云端备份完成</small>
  </SpringDrawerHandle>
</template>

<style scoped>
.demo {
  margin: 0 auto;
  max-width: 100%;
}
.demo :deep(.fx-sdh__body small) {
  font-size: 12px;
  font-weight: 400;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
</style>
`;export{e as default};