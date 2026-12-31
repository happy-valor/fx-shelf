var e=`<script setup lang="ts">
import DotConnect from './DotConnect.vue'
<\/script>

<template>
  <!-- 登录页背景：点线网络铺满整个容器，中央一行标题浮在上面 -->
  <div class="fx-dotdemo" data-fx-target>
    <DotConnect />
    <h1 class="fx-dotdemo__title">连接你的工作空间</h1>
  </div>
</template>

<style scoped>
.fx-dotdemo {
  position: relative;
  width: min(560px, 100%);
  height: 290px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  overflow: hidden;
  display: grid;
  place-items: center;
}
.fx-dotdemo__title {
  position: relative;
  margin: 0;
  padding: 12px 20px;
  border-radius: 10px;
  /* 半透明底衬把标题从背后网络里托出来，深浅色主题都靠 surface 调 */
  background: color-mix(in srgb, var(--fx-surface, #fff) 86%, transparent);
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.08);
  font-size: 26px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};