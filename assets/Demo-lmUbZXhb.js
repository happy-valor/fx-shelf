var e=`<script setup lang="ts">
import { ref } from 'vue'
import PaginationPill from './PaginationPill.vue'

const page = ref(2)
<\/script>

<template>
  <div class="demo">
    <p class="demo__hint">找到 128 条笔记</p>
    <PaginationPill v-model="page" :pages="5" data-fx-target class="demo__pager" />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 100%;
}
.demo__hint {
  margin: 0;
  font-size: 13px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, transparent);
}
.demo__pager {
  width: min(300px, 100%);
}
</style>
`;export{e as default};