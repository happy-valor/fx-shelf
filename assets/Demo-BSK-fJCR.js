var e=`<script setup lang="ts">
import UndoSnackbar from './UndoSnackbar.vue'
<\/script>

<template>
  <!-- data-fx-target 打在组件内部的“删除”按钮上：只有它能触发效果，打在整块会落到列表行文字上 -->
  <div class="demo">
    <UndoSnackbar class="list" />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  width: min(560px, 100%);
  padding-top: 64px; /* 组件给撤销条留了 64px 底部空间，顶部补等量，列表在卡片里才视觉居中 */
}
.list {
  width: min(340px, 100%);
  font-size: 15px;
}
</style>
`;export{e as default};