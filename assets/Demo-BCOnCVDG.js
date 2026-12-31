var e=`<script setup lang="ts">
import { ref } from 'vue'
import StarRating from './StarRating.vue'

const score = ref(0)
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">服务评分</span>
    <StarRating v-model="score" data-fx-target class="demo__stars" />
    <span class="demo__score">{{ score }} 分</span>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  gap: 12px;
  width: min(320px, 100%);
  color: var(--fx-ink, #16181d);
}
.demo__label {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}
.demo__stars {
  flex: 1 1 160px;
}
.demo__score {
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
`;export{e as default};