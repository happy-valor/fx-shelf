var e=`<script setup lang="ts">
import LoadingButton from './LoadingButton.vue'
<\/script>

<template>
  <LoadingButton data-fx-target class="fx-demo-save" idle-text="保存设置" result-text="已保存" :loading-duration="1600" :result-duration="1200" />
</template>

<style scoped>
/* 卡片里按钮本体偏小，放大字号和内边距让主角占到卡片宽度四成以上 */
.fx-demo-save {
  font-size: 18px;
  --fx-lb-pad: 40px;
}
</style>
`;export{e as default};