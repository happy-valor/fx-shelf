var e=`<script setup lang="ts">
import { ref } from 'vue'
import SlideInToast from './SlideInToast.vue'

const shelf = ref<InstanceType<typeof SlideInToast> | null>(null)
<\/script>

<template>
  <div class="demo">
    <button type="button" data-fx-target @click="shelf?.push('草稿已保存')">发送通知</button>
    <SlideInToast ref="shelf" />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 14px;
  max-width: 100%;
}
.demo > button {
  padding: 16px 34px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px color-mix(in srgb, var(--fx-ink, #16181d) 14%, transparent);
  transition: transform 0.15s, box-shadow 0.15s;
}
.demo > button:hover {
  transform: translateY(-1px);
}
.demo > button:active {
  transform: translateY(1px);
  box-shadow: none;
}
.demo > button:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
</style>
`;export{e as default};