var e=`<script setup lang="ts">
import RingLoader from './RingLoader.vue'
<\/script>

<template>
  <div class="demo">
    <RingLoader data-fx-target :size="120" :stroke-width="8" :duration="1600" />
    <p class="demo__hint">正在上传 3 个文件</p>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  width: 100%;
}
.demo__hint {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-size: 13px;
}
</style>
`;export{e as default};