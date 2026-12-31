var e=`<script setup lang="ts">
import BrutalButton from './BrutalButton.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__title">2026 年 11 月巡检记录</p>
    <div class="demo__foot">
      <BrutalButton data-fx-target>开始导出</BrutalButton>
      <span class="demo__note">导出当前筛选结果</span>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: min(560px, 100%);
  height: 300px;
  padding: 24px;
  box-sizing: border-box;
}
.demo__title {
  margin: 0;
  color: var(--fx-ink, #16181d);
  font-size: 22px;
  font-weight: 700;
}
.demo__foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  /* 预留 shadowOffset + liftDistance 的抬升与阴影空间，避免被裁切 */
  gap: 20px;
  padding: 14px;
  margin: -14px;
}
.demo__note {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
  font-size: 14px;
}
</style>
`;export{e as default};