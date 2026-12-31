var e=`<script setup lang="ts">
import AccordionSmooth from './AccordionSmooth.vue'

const faq = [
  {
    title: '修改密码后是否自动退出其他设备？',
    body: '会。修改成功后，其他已登录的设备将在 1 分钟内退出，需要用新密码重新登录。',
  },
]
<\/script>

<template>
  <div class="demo">
    <AccordionSmooth data-fx-target :items="faq" class="acc" />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  width: 100%;
}
.acc {
  width: min(440px, 100%);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  font-size: 15px;
}
.acc :deep(.fx-acc__head) {
  border-radius: 10px 10px 0 0;
}
</style>
`;export{e as default};