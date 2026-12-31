var e=`<script setup lang="ts">
import { ref } from 'vue'
import CheckboxTick from './CheckboxTick.vue'

const on = ref(false)
<\/script>

<template>
  <div class="demo">
    <CheckboxTick v-model="on" :size="64" data-fx-target />
    <span class="demo__label">开启自动保存</span>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: 100%;
}
.demo__label {
  font-size: 16px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};