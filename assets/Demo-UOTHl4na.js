var e=`<script setup lang="ts">
import SpotlightCard from './SpotlightCard.vue'
<\/script>

<template>
  <SpotlightCard class="demo-spot" data-fx-target>
    <p class="demo-spot__label">本月用量</p>
    <p class="demo-spot__value">128 GB</p>
    <p class="demo-spot__delta">较上月 +12%</p>
  </SpotlightCard>
</template>

<style scoped>
.demo-spot {
  width: min(300px, 100%);
  display: grid;
  gap: 8px;
}
.demo-spot__label,
.demo-spot__delta {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
}
.demo-spot__value {
  margin: 0;
  font-size: 46px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
</style>
`;export{e as default};