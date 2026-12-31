var e=`<script setup lang="ts">
import RippleButton from './RippleButton.vue'
<\/script>

<template>
  <div class="demo">
    <RippleButton data-fx-target class="save">保存草稿</RippleButton>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  align-content: center;
  max-width: 100%;
  min-height: 240px;
}
/* 父级 scoped 样式能落到子组件根节点：把按钮放大到卡片宽度四成以上 */
.save {
  font-size: 24px;
  padding: 18px 44px;
}
</style>
`;export{e as default};