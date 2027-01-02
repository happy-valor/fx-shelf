var e=`<script setup lang="ts">
import ParticlePortrait from './ParticlePortrait.vue'
<\/script>

<template>
  <div class="demo">
    <ParticlePortrait data-fx-target class="portrait" />
    <p class="hint">移动指针打散，松手聚回</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
}
.portrait {
  width: min(320px, 100%);
  height: 268px;
}
.hint {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};