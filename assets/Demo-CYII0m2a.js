var e=`<script setup lang="ts">
import TextStrokeFill from './TextStrokeFill.vue'
<\/script>

<template>
  <div class="demo">
    <TextStrokeFill class="title" data-fx-target :stroke-width="2">开始创作</TextStrokeFill>
    <p class="hint">悬停标题查看描边填充</p>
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
  font-size: 56px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.hint {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
</style>
`;export{e as default};