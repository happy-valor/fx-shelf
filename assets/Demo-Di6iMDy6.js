var e=`<script setup lang="ts">
import HeatmapCells from './HeatmapCells.vue'

// 行优先：周一到周日 × 5 周
const values = [
  3, 0, 8, 14, 0,
  6, 22, 12, 4, 0,
  0, 9, 38, 27, 12,
  15, 4, 42, 21, 33,
  2, 12, 45, 18, 7,
  0, 6, 12, 30, 49,
  11, 0, 5, 16, 9,
]
<\/script>

<template>
  <div class="demo">
    <HeatmapCells data-fx-target :values="values" :weeks="5" :cell-size="28" :gap="6" :hover-scale="1.5" />
    <p class="cap">近 5 周贡献</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
}
.cap {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};