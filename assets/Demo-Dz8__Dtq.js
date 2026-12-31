var e=`<script setup lang="ts">
import GooeyMetaballs from './GooeyMetaballs.vue'
<\/script>

<template>
  <div class="demo">
    <GooeyMetaballs data-fx-target class="stage">
      <h1 class="line">开始协作</h1>
    </GooeyMetaballs>
  </div>
</template>

<style scoped>
.demo {
  width: min(560px, 100%);
}
.stage {
  height: 300px;
  border-radius: 16px;
}
.line {
  margin: 0;
  /* 固定字号：vw 在 340px 展示卡里会放大导致折行贴边，40px 保证一行居中留边距 */
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
</style>
`;export{e as default};