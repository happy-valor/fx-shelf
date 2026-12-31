var e=`<script setup lang="ts">
import SkeletonShimmer from './SkeletonShimmer.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <p class="demo__hint">正在加载文章</p>
    <div class="demo__list">
      <SkeletonShimmer />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 12px;
  width: min(560px, 100%);
  max-width: 100%;
}
.demo__hint {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-size: 13px;
}
.demo__list {
  width: 100%;
  max-width: 420px;
  padding: 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
}
</style>
`;export{e as default};