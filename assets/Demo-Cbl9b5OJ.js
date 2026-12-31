var e=`<script setup lang="ts">
import GlassSheenPanel from './GlassSheenPanel.vue'
<\/script>

<template>
  <!-- 放慢扫过时长：截图在悬停后约两秒才拍，band 要还在面板中部才看得见 -->
  <GlassSheenPanel data-fx-target :sheen-duration="4500" class="demo-card">
    <p class="demo-card__state">同步中</p>
  </GlassSheenPanel>
</template>

<style scoped>
.demo-card {
  width: min(420px, 100%);
  height: 220px;
}
.demo-card__state {
  margin: 0;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.04em;
}
</style>
`;export{e as default};