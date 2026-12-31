var e=`<script setup lang="ts">
import DuotoneImage from './DuotoneImage.vue'
<\/script>

<template>
  <figure class="demo">
    <DuotoneImage data-fx-target class="shot" />
    <figcaption class="name">复古胶片相机</figcaption>
  </figure>
</template>

<style scoped>
.demo {
  margin: 0;
  display: grid;
  justify-items: center;
  gap: 10px;
  width: min(320px, 100%);
  padding: 14px;
  border: 1px solid color-mix(in oklab, var(--fx-line, #d9dce1) 70%, transparent);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
}
.shot {
  width: 100%;
}
.name {
  font-size: 14px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
}
</style>
`;export{e as default};