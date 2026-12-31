var e=`<script setup lang="ts">
import MorphIcon from './MorphIcon.vue'
<\/script>

<template>
  <div class="demo">
    <div class="bar">
      <MorphIcon data-fx-target :size="28" :stroke-width="2.5" />
      <span class="bar__title">导航</span>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 560px;
  min-height: 300px;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff)),
    var(--fx-surface, #fff)
  );
}
.bar {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  max-width: min(340px, calc(100% - 48px));
  padding: 10px 16px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 10px 28px rgb(0 0 0 / 0.08);
}
.bar__title {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 20px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};