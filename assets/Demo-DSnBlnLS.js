var e=`<script setup lang="ts">
import InfiniteFeed from './InfiniteFeed.vue'
<\/script>

<template>
  <InfiniteFeed data-fx-target class="demo-feed">
    <template #default="{ row }">
      <span class="demo-feed__order">订单 #{{ 1000 + row.id }} · 已发货</span>
    </template>
  </InfiniteFeed>
</template>

<style scoped>
/* 压到 240px：展示卡片只放得下 300px 高，上下留呼吸空间 */
.demo-feed {
  width: min(300px, 100%);
  max-height: 240px;
}
.demo-feed__order {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
`;export{e as default};