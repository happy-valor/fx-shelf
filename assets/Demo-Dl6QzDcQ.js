var e=`<script setup lang="ts">
import UnderlineLink from './UnderlineLink.vue'
<\/script>

<template>
  <p class="demo">
    <span class="demo__note">本次版本新增导出与批量归档，改动清单详见</span>
    <UnderlineLink href="#changelog" data-fx-target class="demo__link">更新日志</UnderlineLink>
  </p>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 6px;
  margin: 0;
  max-width: min(560px, 100%);
  text-align: center;
  line-height: 1.5;
}
.demo__note {
  color: color-mix(in oklab, var(--fx-ink, #16181d) 68%, var(--fx-surface, #fff));
  font-size: 15px;
}
.demo__link {
  font-size: 34px;
  font-weight: 600;
}
</style>
`;export{e as default};