var e=`<script setup lang="ts">
import ScrollDrawLine from './ScrollDrawLine.vue'

const steps = [
  { title: '已下单', time: '09:20', description: '支付成功，等待仓库拣货' },
  { title: '已发货', time: '14:05', description: '快递已揽收，运单号已生成' },
  { title: '运输中', time: '18:30', description: '已到达杭州转运中心' },
  { title: '已签收', time: '次日 11:10', description: '本人签收，感谢使用' },
]
<\/script>

<template>
  <div class="demo">
    <p class="demo__title">订单物流</p>
    <div class="demo__card" data-fx-target>
      <ScrollDrawLine :items="steps" :node-threshold="0.72" />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  width: min(320px, 100%);
}
.demo__title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
}
.demo__card {
  height: 248px;
  overflow-y: auto;
  overscroll-behavior: contain;
  box-sizing: border-box;
  padding: 14px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.06);
  scrollbar-width: none;
}
</style>
`;export{e as default};