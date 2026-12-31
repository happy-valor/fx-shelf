var e=`<script setup lang="ts">
import SparklineDraw from './SparklineDraw.vue'
<\/script>

<template>
  <div class="demo">
    <div class="demo__head">
      <span class="demo__title">近 7 日活跃用户</span>
      <span class="demo__total">14,920</span>
    </div>
    <SparklineDraw :data="[1820, 2060, 1940, 2240, 2080, 2460, 2320]" data-fx-target class="demo__spark" />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  width: min(320px, 100%);
  color: var(--fx-ink, #16181d);
}
.demo__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  width: 100%;
}
.demo__title {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.demo__total {
  font-size: 24px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.demo__spark {
  width: 100%;
  height: 88px;
}
</style>
`;export{e as default};