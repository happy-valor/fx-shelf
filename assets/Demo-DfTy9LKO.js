var e=`<script setup lang="ts">
import GlassPanel from './GlassPanel.vue'
<\/script>

<template>
  <div class="demo">
    <GlassPanel data-fx-target class="demo__card">
      <p class="demo__label">本月支出</p>
      <p class="demo__value">¥2,480</p>
    </GlassPanel>
  </div>
</template>

<style scoped>
.demo {
  width: min(420px, 100%);
}
.demo__card {
  padding: 8px 4px;
}
.demo__label {
  margin: 0 0 6px;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.demo__value {
  margin: 0;
  font-size: 40px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
`;export{e as default};