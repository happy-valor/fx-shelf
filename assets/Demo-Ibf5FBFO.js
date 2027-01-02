var e=`<script setup lang="ts">
import ExplodedView from './ExplodedView.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__title">镜头结构</p>
    <!-- 文字放舞台外面：零件散到底也不会压住字 -->
    <ExplodedView data-fx-target :explode-distance="44" />
    <p class="demo__hint">向下滚动查看拆解</p>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: min(420px, 100%);
}
.demo__title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
}
.demo__hint {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};