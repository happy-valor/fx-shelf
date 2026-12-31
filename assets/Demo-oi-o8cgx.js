var e=`<script setup lang="ts">
import StaggerList from './StaggerList.vue'

const todos = ['提交周报', '预约评审', '更新合同', '整理素材', '回复客户']
<\/script>

<template>
  <div class="demo">
    <StaggerList :items="todos" data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
</style>
`;export{e as default};