var e=`<script setup lang="ts">
import FlipSortList from './FlipSortList.vue'

const todos = [
  { id: 't1', name: '续缴车辆保养费', date: '12-04' },
  { id: 't2', name: '给阳台换照明灯', date: '12-08' },
  { id: 't3', name: '整理上半年的票据', date: '12-15' },
  { id: 't4', name: '预约口腔洁牙', date: '12-19' },
  { id: 't5', name: '换季衣物送洗', date: '12-26' },
]
<\/script>

<template>
  <!-- data-fx-target 打在组件内部的标题按钮上：只有它能切换排序，整块打会落到列表行中间 -->
  <FlipSortList :items="todos" class="demo" />
</template>

<style scoped>
.demo {
  width: min(320px, 100%);
}
</style>
`;export{e as default};