var e=`<script setup lang="ts">
import BentoGrid from './BentoGrid.vue'

const entries = [
  { title: '项目概览', desc: '12 个进行中', span: 2 },
  { title: '待办事项', desc: '8 项待处理', span: 1 },
  { title: '最近动态', desc: '刚刚更新', span: 1 },
  { title: '成员', desc: '9 名成员', span: 1 },
  { title: '文件', desc: '34 份', span: 1 },
  { title: '运行日志', desc: '最近 7 天', span: 2 },
]
<\/script>

<template>
  <div class="demo">
    <BentoGrid :items="entries" data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  width: min(560px, 100%);
}
</style>
`;export{e as default};