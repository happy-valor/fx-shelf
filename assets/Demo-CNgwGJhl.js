var e=`<script setup lang="ts">
import FilmGrain from './FilmGrain.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <FilmGrain />
    <p class="demo__title">胶片颗粒</p>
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
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};