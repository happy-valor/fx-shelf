var e=`<script setup lang="ts">
import { ref } from 'vue'
import MasonryFilter from './MasonryFilter.vue'

const shots = [
  { id: 's1', category: '人像', aspect: 1.5, label: '逆光侧脸' },
  { id: 's2', category: '建筑', aspect: 0.9, label: '清水混凝土' },
  { id: 's3', category: '插画', aspect: 1.2, label: '夜色街区' },
  { id: 's4', category: '人像', aspect: 1, label: '棚拍半身' },
  { id: 's5', category: '建筑', aspect: 1.4, label: '连廊透视' },
  { id: 's6', category: '插画', aspect: 0.85, label: '植物标本' },
  { id: 's7', category: '人像', aspect: 1.1, label: '街头抓拍' },
  { id: 's8', category: '建筑', aspect: 1.3, label: '旋转楼梯' },
]

const active = ref('全部')
<\/script>

<template>
  <!-- data-fx-target 打在组件内部的分类标签上：根元素的中点落在卡片上，点了不生效 -->
  <MasonryFilter v-model:active="active" :items="shots" :column-width="92" :gap="8" class="demo" />
</template>

<style scoped>
.demo {
  width: min(330px, 100%);
}
</style>
`;export{e as default};