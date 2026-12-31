var e=`<script setup lang="ts">
import BrutalButton from './BrutalButton.vue'
<\/script>

<template>
  <div class="demo">
    <BrutalButton
      data-fx-target
      class="big"
      :border-width="4"
      :shadow-offset="12"
      :lift-offset="8"
    >开始创建</BrutalButton>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
}
/* 放大按钮本体，380×320 的展示卡里主角占到四成以上 */
.big {
  font-size: 26px;
}
</style>
`;export{e as default};