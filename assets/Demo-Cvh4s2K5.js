var e=`<script setup lang="ts">
import FlipClock from './FlipClock.vue'
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">到达时间</span>
    <FlipClock data-fx-target class="demo__clock" />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.demo__label {
  font-size: 13px;
  letter-spacing: 0.18em;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.demo__clock {
  font-size: clamp(34px, 10vw, 46px);
}
</style>
`;export{e as default};