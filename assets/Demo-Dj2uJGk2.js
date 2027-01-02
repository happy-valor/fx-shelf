var e=`<script setup lang="ts">
import CanvasPanGrid from './CanvasPanGrid.vue'
<\/script>

<template>
  <div class="demo">
    <div class="frame">
      <span class="hint">拖动画布</span>
      <CanvasPanGrid class="canvas" data-fx-target />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
.frame {
  position: relative;
  width: min(320px, 100%);
  height: 240px;
}
/* 提示文字放在画布外面的白色留白上，跟画布明显分开 */
.hint {
  position: absolute;
  left: 0;
  top: 4px;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.canvas {
  position: absolute;
  left: 0;
  top: 24px;
  width: 100%;
  height: calc(100% - 24px);
}
</style>
`;export{e as default};