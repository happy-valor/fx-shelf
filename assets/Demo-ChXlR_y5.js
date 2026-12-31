var e=`<script setup lang="ts">
import DotsLoader from './DotsLoader.vue'
<\/script>

<template>
  <div class="demo">
    <div class="bubble">周六下午的场馆还开放吗</div>
    <div class="waiting">
      <DotsLoader data-fx-target :dot-size="14" :gap="10" :lift="10" />
      <span class="hint">正在输入</span>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 16px;
  width: 100%;
}
.bubble {
  max-width: min(280px, 100%);
  padding: 12px 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px 16px 16px 4px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font-size: 15px;
  line-height: 1.5;
}
.waiting {
  display: flex;
  align-items: center;
  gap: 12px;
}
.hint {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 13px;
}
</style>
`;export{e as default};