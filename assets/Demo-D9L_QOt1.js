var e=`<script setup lang="ts">
import OtpInput from './OtpInput.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__tip">验证码已发送至 138****2210</p>
    <OtpInput data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 100%;
}
.demo__tip {
  margin: 0;
  font-size: 13px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};