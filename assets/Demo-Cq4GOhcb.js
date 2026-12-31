var e=`<script setup lang="ts">
import CopyButton from './CopyButton.vue'
<\/script>

<template>
  <!-- API 文档里一行参数说明，右侧带复制按钮 -->
  <div class="fx-cbdemo">
    <code class="fx-cbdemo__row">GET /api/v1/devices/export</code>
    <CopyButton class="fx-cbdemo__btn" data-fx-target text="GET /api/v1/devices/export" :icon-size="22" />
  </div>
</template>

<style scoped>
.fx-cbdemo {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 100%;
}
.fx-cbdemo__row {
  padding: 4px 10px;
  border: 1px dashed var(--fx-line, #d9dce1);
  border-radius: 6px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-family: ui-monospace, "SF Mono", Menlo, monospace;
  font-size: 13px;
  max-width: 100%;
  white-space: nowrap;
}
/* 组件用 font: inherit，主角的字号和内边距在这里放大 */
.fx-cbdemo__btn {
  font-size: 20px;
  padding: 16px 28px;
}
</style>
`;export{e as default};