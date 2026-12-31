var e=`<script setup lang="ts">
import { ref } from 'vue'
import SwitchStretch from './SwitchStretch.vue'

const on = ref(false)
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">自动保存</span>
    <SwitchStretch v-model="on" data-fx-target />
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
  color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent);
  font-size: 15px;
}
</style>
`;export{e as default};