var e=`<script setup lang="ts">
import OrbitLoader from './OrbitLoader.vue'
<\/script>

<template>
  <div class="demo">
    <!-- 展示卡片 380×320，把轨道放大到卡片宽度四成以上才看得出效果 -->
    <OrbitLoader :radius-x="72" :radius-y="30" data-fx-target />
    <p class="demo__text">正在同步</p>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  max-width: 100%;
}
.demo__text {
  margin: 0;
  white-space: nowrap;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 70%, transparent);
  font-size: 15px;
}
</style>
`;export{e as default};