var e=`<script setup lang="ts">
import { ref } from 'vue'
import SpiralGallery from './SpiralGallery.vue'

const index = ref(0)
<\/script>

<template>
  <div class="demo">
    <!-- 滚动发生在画廊自己身上，data-fx-target 加在组件根上 -->
    <SpiralGallery data-fx-target @change="index = $event" />
    <p class="cap">方案 {{ String(index + 1).padStart(2, '0') }} / 12</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
  width: min(560px, 100%);
}
.cap {
  margin: 0;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-variant-numeric: tabular-nums;
}
</style>
`;export{e as default};