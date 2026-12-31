var e=`<script setup lang="ts">
import WaveLines from './WaveLines.vue'
<\/script>

<template>
  <!-- 空状态卡片：波浪线铺满整个卡片作背景，文字浮在线上面 -->
  <div class="fx-wavedemo" data-fx-target>
    <WaveLines />
    <p class="fx-wavedemo__title">暂无数据</p>
  </div>
</template>

<style scoped>
.fx-wavedemo {
  position: relative;
  width: min(560px, 100%);
  height: 290px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  display: grid;
  place-items: center;
  overflow: hidden;
}
.fx-wavedemo__title {
  position: relative;
  margin: 0;
  font-size: 26px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};