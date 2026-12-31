var e=`<script setup lang="ts">
import AutocompleteField from './AutocompleteField.vue'
<\/script>

<template>
  <div class="demo">
    <AutocompleteField
      class="box"
      data-fx-target
      :candidates="['Vue 3', 'Vite', 'TypeScript']"
      placeholder="输入项目名"
      aria-label="搜索文档"
    />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  width: min(560px, 100%);
}
.box {
  width: min(320px, 100%);
  font-size: 20px;
}
</style>
`;export{e as default};