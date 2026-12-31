var e=`<script setup lang="ts">
import TypewriterText from './TypewriterText.vue'
<\/script>

<template>
  <div class="demo">
    <TypewriterText data-fx-target class="demo__line" />
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  max-width: 100%;
}
.demo__line {
  /* 380×320 卡片里最长句保持单行，换行会把文字块挤成左下 */
  font-size: 32px;
  font-weight: 600;
  white-space: nowrap;
}
</style>
`;export{e as default};