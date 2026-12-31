var e=`<script setup lang="ts">
import FloatingLabel from './FloatingLabel.vue'
<\/script>

<template>
  <div class="demo">
    <FloatingLabel data-fx-target type="text" maxlength="20" autocomplete="nickname" spellcheck="false">昵称</FloatingLabel>
    <p class="demo__hint">昵称会显示在评论中</p>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: min(280px, 100%);
  /* 输入框和标签共用这个字号，初始状态才能同字号同基线 */
  font-size: 17px;
}
.demo__hint {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 13px;
}
</style>
`;export{e as default};