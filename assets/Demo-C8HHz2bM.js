var e=`<script setup lang="ts">
import ImageCropFrame from './ImageCropFrame.vue'
<\/script>

<template>
  <div class="fx-crop-demo">
    <ImageCropFrame class="fx-crop-demo__stage" data-fx-target />
    <p class="fx-crop-demo__tip">拖动框或四角调整头像</p>
  </div>
</template>

<style scoped>
.fx-crop-demo {
  display: grid;
  justify-items: center;
  gap: 10px;
  width: min(280px, 100%);
}
.fx-crop-demo__stage {
  width: 100%;
}
.fx-crop-demo__tip {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};