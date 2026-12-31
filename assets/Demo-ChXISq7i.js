var e=`<script setup lang="ts">
import SearchExpand from './SearchExpand.vue'
<\/script>

<template>
  <div class="demo">
    <div class="demo__bar">
      <span class="demo__title">文档中心</span>
      <SearchExpand data-fx-target placeholder="搜索文档" class="demo__search" />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: min(100%, 340px);
}
.demo__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 2px 10px rgb(0 0 0 / 6%);
}
.demo__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
  white-space: nowrap;
}
.demo__search {
  flex: 1;
  min-width: 0;
}
</style>
`;export{e as default};