var e=`<script setup lang="ts">
import ArrowSwapButton from './ArrowSwapButton.vue'
<\/script>

<template>
  <div class="demo">
    <p class="step">第 2 步，共 4 步</p>
    <ArrowSwapButton data-fx-target class="next">下一步</ArrowSwapButton>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  max-width: 100%;
}
.step {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 14px;
}
.next {
  font-size: 22px;
}
</style>
`;export{e as default};