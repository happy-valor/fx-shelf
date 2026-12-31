var e=`<script setup lang="ts">
import { ref } from 'vue'
import RangeBubbleSlider from './RangeBubbleSlider.vue'

const volume = ref(64)
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">音量</span>
    <RangeBubbleSlider v-model="volume" data-fx-target class="demo__slider" />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  gap: 16px;
  width: min(420px, 100%);
}
.demo__label {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-size: 15px;
  white-space: nowrap;
}
.demo__slider {
  flex: 1;
  min-width: 0;
}
</style>
`;export{e as default};