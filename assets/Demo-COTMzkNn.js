var e=`<script setup lang="ts">
import AsciiFlow from './AsciiFlow.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <AsciiFlow class="demo__bg" />
    <div class="demo__text" aria-hidden="true">
      <p class="demo__title">日志流</p>
      <p class="demo__sub">12,480 条事件待分析</p>
    </div>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(560px, 100%);
  height: 300px;
  overflow: hidden;
}
.demo__bg {
  position: absolute;
  inset: 0;
}
.demo__text {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 10px;
  text-align: center;
  /* 文字要让位给指针事件，空洞才能跟着指针走 */
  pointer-events: none;
}
.demo__title {
  margin: 0;
  padding: 6px 18px;
  border-radius: 10px;
  /* 底色半透明垫一层，标题压住字符仍清晰，又透出背后的流动 */
  background: color-mix(in srgb, var(--fx-surface, #fff) 78%, transparent);
  color: var(--fx-ink, #16181d);
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 0.08em;
}
.demo__sub {
  margin: 0;
  padding: 2px 12px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--fx-surface, #fff) 60%, transparent);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent);
  font-size: 14px;
}
</style>
`;export{e as default};