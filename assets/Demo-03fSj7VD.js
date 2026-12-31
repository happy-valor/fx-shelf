var e=`<script setup lang="ts">
import { ref } from 'vue'
import StepperRoll from './StepperRoll.vue'

const count = ref(1)
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">数量</span>
    <StepperRoll v-model="count" data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  max-width: 100%;
}
.demo__label {
  font-size: 15px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};