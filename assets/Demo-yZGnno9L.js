var e=`<script setup lang="ts">
import { ref } from 'vue'
import PasswordReveal from './PasswordReveal.vue'

const pwd = ref('hunter2')
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">密码</span>
    <PasswordReveal v-model="pwd" data-fx-target class="demo__field" />
  </div>
</template>

<style scoped>
/* 输入框按内容收宽（inline-flex），整组水平居中，卡片里不再偏左 */
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: 100%;
}
.demo__label {
  font-size: 13px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, transparent);
}
.demo__field {
  font-size: 20px;
}
</style>
`;export{e as default};