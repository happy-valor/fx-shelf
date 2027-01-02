var e=`<script setup lang="ts">
import LiquidDistortion from './LiquidDistortion.vue'
<\/script>

<template>
  <div class="demo">
    <LiquidDistortion data-fx-target />
    <p class="tip">移动鼠标查看水波反光</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
  width: min(560px, 100%);
}
.tip {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};