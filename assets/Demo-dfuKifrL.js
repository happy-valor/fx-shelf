var e=`<script setup lang="ts">
import GradientTextSweep from './GradientTextSweep.vue'
<\/script>

<template>
  <div class="demo">
    <GradientTextSweep data-fx-target class="demo__title" text="正在同步数据" />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  max-width: 100%;
}
.demo__title {
  /* 330px 宽时六个字保持单行，换行会把焦点块挤散 */
  font-size: 40px;
  font-weight: 700;
  white-space: nowrap;
}
</style>
`;export{e as default};