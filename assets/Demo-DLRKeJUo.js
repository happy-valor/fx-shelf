var e=`<script setup lang="ts">
import AuroraBackground from './AuroraBackground.vue'
<\/script>

<template>
  <div class="demo">
    <AuroraBackground class="demo__bg" :band-count="4" />
    <div class="demo__card">
      <h1 class="demo__title">欢迎回来</h1>
      <button type="button" data-fx-target class="demo__btn">继续</button>
    </div>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(560px, 100%);
  height: 300px;
  border-radius: 12px;
  overflow: hidden;
}
.demo__bg {
  position: absolute;
  inset: 0;
}
.demo__card {
  position: relative;
  height: 100%;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 16px;
}
.demo__title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
.demo__btn {
  padding: 14px 44px;
  border: 0;
  border-radius: 10px;
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
}
.demo__btn:hover {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 85%, var(--fx-ink, #16181d));
}
.demo__btn:focus-visible {
  outline: 2px solid var(--fx-ink, #16181d);
  outline-offset: 3px;
}
</style>
`;export{e as default};