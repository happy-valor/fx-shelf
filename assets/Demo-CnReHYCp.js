var e=`<script setup lang="ts">
import CalendarRangeSlide from './CalendarRangeSlide.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__tip">行程日期 · 入住 / 退房</p>
    <CalendarRangeSlide data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
  width: min(330px, 100%);
  min-width: 0;
}
.demo__tip {
  margin: 0;
  font-size: 12px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};