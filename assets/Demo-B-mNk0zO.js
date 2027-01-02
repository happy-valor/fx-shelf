var e=`<script setup lang="ts">
import { ref } from 'vue'
import RubberBandSlider from './RubberBandSlider.vue'

const volume = ref(60)
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">音量</span>
    <RubberBandSlider v-model="volume" class="demo__slider" data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  gap: 48px;
  width: min(420px, 100%);
  color: var(--fx-ink, #16181d);
}
.demo__label {
  font-size: 15px;
}
.demo__slider {
  flex: 1;
  min-width: 0;
  font-size: 17px;
}
</style>
`;export{e as default};