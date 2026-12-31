var e=`<script setup lang="ts">
import ScrollytellingSteps from './ScrollytellingSteps.vue'

const steps = [
  { title: '已下单', body: '库存已锁定，等待仓库拣货' },
  { title: '已发货', body: '包裹交承运方，可查物流单号' },
  { title: '已签收', body: '确认收货后货款结给商家' },
]
<\/script>

<template>
  <div class="demo" data-fx-target tabindex="0" aria-label="订单状态说明，向下滚动查看各步骤">
    <ScrollytellingSteps :steps="steps" :sticky-top="16" :step-min-height="'132px'" />
  </div>
</template>

<style scoped>
/* 固定高度的滚动容器：吸顶和步骤判定都相对它发生 */
.demo {
  width: min(336px, 100%);
  height: 268px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 10px 14px;
  box-sizing: border-box;
  border-radius: 12px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
  scrollbar-width: none;
}
.demo::-webkit-scrollbar {
  display: none;
}
</style>
`;export{e as default};