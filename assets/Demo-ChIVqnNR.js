var e=`<script setup lang="ts">
import HueRingPicker from './HueRingPicker.vue'
<\/script>

<template>
  <div class="demo">
    <HueRingPicker data-fx-target />
    <p class="demo__tip">拖动选择品牌色</p>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  max-width: 100%;
}
.demo__tip {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};