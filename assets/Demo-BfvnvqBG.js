var e=`<script setup lang="ts">
import ChatStream from './ChatStream.vue'
<\/script>

<template>
  <div class="demo">
    <div class="bubble">
      <ChatStream data-fx-target />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  align-items: center;
  width: min(560px, 100%);
  min-height: 300px;
}
.bubble {
  max-width: 100%;
  padding: 16px 20px;
  border-radius: 14px 14px 14px 4px;
  border: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent);
  background: color-mix(in srgb, var(--fx-surface, #fff) 88%, var(--fx-ink, #16181d));
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.08);
  font-size: 17px;
  line-height: 1.7;
}
</style>
`;export{e as default};