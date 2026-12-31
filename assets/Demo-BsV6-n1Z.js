var e=`<script setup lang="ts">
import ScalePressButton from './ScalePressButton.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__note">修改后保存</p>
    <ScalePressButton data-fx-target />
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
.demo__note {
  margin: 0;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};