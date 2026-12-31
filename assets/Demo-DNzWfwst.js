var e=`<script setup lang="ts">
import HoldToConfirmButton from './HoldToConfirmButton.vue'
<\/script>

<template>
  <div class="demo">
    <HoldToConfirmButton data-fx-target class="del">删除项目</HoldToConfirmButton>
    <p>长按确认</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 100%;
}
.del {
  font-size: 22px;
  padding: 18px 44px;
}
p {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};