var e=`<script setup lang="ts">
import ParticlePortrait from './ParticlePortrait.vue'
<\/script>

<template>
  <div class="demo">
    <div class="portrait">
      <ParticlePortrait data-fx-target />
    </div>
    <p class="tip">移动指针打散，离开后聚回</p>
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
  height: 252px;
}
.tip {
  margin: 0;
  font-size: 12px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
}
</style>
`;export{e as default};