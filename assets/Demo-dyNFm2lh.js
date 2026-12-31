var e=`<script setup lang="ts">
import FabMenu from './FabMenu.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__subject">季度报销单已提交</p>
    <FabMenu data-fx-target class="demo__fab" />
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(320px, 100%);
  height: 300px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background:
    repeating-linear-gradient(to bottom, transparent 0 30px, color-mix(in srgb, var(--fx-line, #d9dce1) 55%, transparent) 30px 31px),
    var(--fx-surface, #fff);
}
.demo__subject {
  margin: 18px 0 0 16px;
  color: var(--fx-ink, #16181d);
  font-size: 15px;
  font-weight: 600;
}
.demo__fab {
  position: absolute;
  right: 12px;
  bottom: 12px;
}
</style>
`;export{e as default};