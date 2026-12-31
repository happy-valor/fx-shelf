var e=`<script setup lang="ts">
import MarqueeText from './MarqueeText.vue'
<\/script>

<template>
  <div class="demo">
    <MarqueeText data-fx-target class="demo__bar">今晚 02:00 维护，期间服务可能短暂不可用</MarqueeText>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  width: 100%;
  max-width: 100%;
}
.demo__bar {
  padding: 16px 0;
  border-top: 1px solid var(--fx-line, #d9dce1);
  border-bottom: 1px solid var(--fx-line, #d9dce1);
  font-size: 24px;
  font-weight: 600;
}
</style>
`;export{e as default};