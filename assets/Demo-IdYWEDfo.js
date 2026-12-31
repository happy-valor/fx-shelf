var e=`<script setup lang="ts">
import AuroraBackground from './AuroraBackground.vue'
<\/script>

<template>
  <div class="demo">
    <AuroraBackground data-fx-target class="stage">
      <p class="line">夜间模式已开启</p>
    </AuroraBackground>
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
  /* 固定字号：vw 在 340px 展示卡里会放大导致折行贴边，34px 保证一行居中留边距 */
  font-size: 34px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
</style>
`;export{e as default};