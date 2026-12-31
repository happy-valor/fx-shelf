var e=`<script setup lang="ts">
import { ref } from 'vue'
import CheckboxTick from './CheckboxTick.vue'

const agreed = ref(false)
<\/script>

<template>
  <section class="demo">
    <h2 class="demo__title">通知设置</h2>
    <CheckboxTick v-model="agreed" :size="22" data-fx-target class="demo__row">
      <span class="demo__label">同意接收产品更新邮件</span>
      <span class="demo__note">我们每月发出一封更新通讯，介绍新功能与安全公告，不推送第三方广告。邮箱地址仅用于本次订阅。</span>
    </CheckboxTick>
    <p class="demo__state">{{ agreed ? '已同意，取消勾选即可退订。' : '尚未订阅，勾选后即可接收。' }}</p>
  </section>
</template>

<style scoped>
.demo {
  max-width: min(100%, 380px);
  color: var(--fx-ink, #16181d);
}
.demo__title {
  margin: 0 0 14px;
  font-size: 16px;
  font-weight: 600;
}
.demo__row {
  font-size: 15px;
}
.demo__label {
  font-weight: 500;
}
.demo__note {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, var(--fx-surface, #fff));
}
.demo__state {
  margin: 14px 0 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, var(--fx-surface, #fff));
}
</style>
`;export{e as default};