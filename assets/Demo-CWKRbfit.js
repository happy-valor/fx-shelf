var e=`<script setup lang="ts">
import StatDelta from './StatDelta.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__title">今日订单</p>
    <StatDelta data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.demo__title {
  margin: 0;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};