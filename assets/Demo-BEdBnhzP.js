var e=`<script setup lang="ts">
import MeshGradient from './MeshGradient.vue'
<\/script>

<template>
  <div class="demo">
    <MeshGradient data-fx-target class="card">
      <p class="stat">本月新增 2,480 位用户</p>
    </MeshGradient>
  </div>
</template>

<style scoped>
.demo {
  width: min(560px, 100%);
}
.card {
  height: 300px;
  border-radius: 16px;
}
.stat {
  margin: 0;
  /* 固定字号：vw 在 380px 展示卡里会放大导致折行贴边，24px 保证一行居中留边距 */
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
</style>
`;export{e as default};