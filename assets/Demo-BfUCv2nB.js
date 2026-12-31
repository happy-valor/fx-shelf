var e=`<script setup lang="ts">
import BentoGrid from './BentoGrid.vue'
<\/script>

<template>
  <div class="demo">
    <BentoGrid>
      <button type="button" class="fx-bento-demo__card" style="--span: 1">最近订单</button>
      <button type="button" data-fx-target class="fx-bento-demo__card" style="--span: 2">待处理 12 单</button>
      <button type="button" class="fx-bento-demo__card" style="--span: 1">库存告警</button>
    </BentoGrid>
  </div>
</template>

<style scoped>
.demo {
  width: min(560px, 100%);
}
.fx-bento-demo__card {
  height: 48px;
  padding: 0 8px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font-size: 13px;
  cursor: pointer;
}
.fx-bento-demo__card:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};