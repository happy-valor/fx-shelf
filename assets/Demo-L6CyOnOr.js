var e=`<script setup lang="ts">
import AuroraBackground from './AuroraBackground.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <AuroraBackground />
    <p class="demo__title">夜间模式已开启</p>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(560px, 100%);
  height: 300px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px;
  background: var(--fx-surface, #fff);
  display: grid;
  place-items: center;
}
.demo__title {
  position: relative;
  margin: 0;
  font-size: 34px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--fx-ink, #16181d);
  text-shadow: 0 1px 12px rgb(0 0 0 / 0.18);
}
</style>
`;export{e as default};