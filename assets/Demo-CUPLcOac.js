var e=`<script setup lang="ts">
import CoverflowCarousel from './CoverflowCarousel.vue'

const drops = [
  { title: '春季新品', tag: '上新' },
  { title: '夏季精选', tag: '热卖' },
  { title: '秋季新款', tag: '预订' },
]
<\/script>

<template>
  <CoverflowCarousel data-fx-target class="demo" :items="drops" />
</template>

<style scoped>
.demo {
  /* 展示台是居中网格，百分号会按内容的最大宽度算，必须用视口单位封顶 */
  width: min(560px, calc(100vw - 48px));
}
</style>
`;export{e as default};