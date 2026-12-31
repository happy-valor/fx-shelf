var e=`<script setup lang="ts">
import ParallaxLayers from './ParallaxLayers.vue'
<\/script>

<template>
  <ParallaxLayers data-fx-target>
    <div class="demo__text">
      <h1 class="demo__title">山与城</h1>
      <p class="demo__hint">向下滚动，近处的山坡走得快</p>
    </div>
  </ParallaxLayers>
</template>

<style scoped>
/* 半透底垫：前景层滚上来时文字仍读得清 */
.demo__text {
  padding: 14px 26px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--fx-surface, #fff) 84%, transparent);
}
.demo__title {
  margin: 0;
  font-size: 46px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.15;
}
.demo__hint {
  margin: 8px 0 0;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};