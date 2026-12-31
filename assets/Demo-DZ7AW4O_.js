var e=`<script setup lang="ts">
import SplitCompare from './SplitCompare.vue'
<\/script>

<template>
  <div class="demo">
    <SplitCompare data-fx-target class="demo__cmp" :initial-position="50" />
    <p class="demo__hint">拖动中线或按左右方向键</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 12px;
  width: min(440px, 100%);
}
.demo__cmp {
  height: 216px;
}
.demo__hint {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
}
</style>
`;export{e as default};