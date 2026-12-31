var e=`<script setup lang="ts">
import GradientBorder from './GradientBorder.vue'
<\/script>

<template>
  <GradientBorder data-fx-target class="order">
    <div class="order__head">
      <strong class="order__no">订单 #2048</strong>
      <span class="order__status">待发货</span>
    </div>
    <p class="order__item">小米 智能家庭屏 10 × 1</p>
  </GradientBorder>
</template>

<style scoped>
.order {
  width: 280px;
  max-width: 100%;
  padding: 20px 22px;
}
.order__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 14px;
}
.order__no {
  font-size: 21px;
}
.order__status {
  padding: 3px 10px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--fx-accent, #e5482d) 12%, var(--fx-surface, #fff));
  color: var(--fx-accent, #e5482d);
  font-size: 13px;
}
.order__item {
  margin: 8px 0 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 64%, var(--fx-surface, #fff));
  font-size: 14px;
}
</style>
`;export{e as default};