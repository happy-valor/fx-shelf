var e=`<script setup lang="ts">
import GlitchText from './GlitchText.vue'
<\/script>

<template>
  <div class="demo">
    <GlitchText data-fx-target class="title">连接中断</GlitchText>
    <p class="hint">信号受到干扰，正在尝试恢复</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 100%;
}
.title {
  font-size: 48px;
  font-weight: 700;
  letter-spacing: 2px;
}
.hint {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};