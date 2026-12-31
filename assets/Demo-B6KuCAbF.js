var e=`<script setup lang="ts">
import ParticleTrail from './ParticleTrail.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <ParticleTrail class="demo__field" />
    <div class="demo__card">
      <p class="demo__title">暂无数据</p>
      <p class="demo__hint">移动指针试试</p>
    </div>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  display: grid;
  place-items: center;
  width: min(560px, 100%);
  height: 300px;
  background: var(--fx-surface, #fff);
  border-radius: 12px;
}
.demo__field {
  position: absolute;
  inset: 0;
  height: auto;
}
.demo__card {
  position: relative;
  display: grid;
  gap: 10px;
  justify-items: center;
  padding: 26px 34px;
  background: color-mix(in srgb, var(--fx-surface, #fff) 88%, transparent);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.08);
  text-align: center;
}
.demo__title {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
}
.demo__hint {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};