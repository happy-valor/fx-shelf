var e=`<script setup lang="ts">
import CustomCursor from './CustomCursor.vue'
<\/script>

<template>
  <div class="demo">
    <CustomCursor class="viewer" data-fx-target>
      <!-- 占位图：内联 SVG 画的山川日落，颜色从四个 fx 变量调深浅 -->
      <svg class="viewer__art" viewBox="0 0 320 200" aria-hidden="true">
        <rect class="sky" width="320" height="200" />
        <circle class="sun" cx="238" cy="58" r="26" />
        <path class="ridge-far" d="M0 200 L0 128 L74 74 L138 142 L188 104 L320 176 L320 200 Z" />
        <path class="ridge-near" d="M0 200 L0 164 L96 118 L178 168 L320 138 L320 200 Z" />
      </svg>
      <p class="viewer__title">作品</p>
      <button type="button" class="viewer__zoom" data-cursor-action>放大</button>
    </CustomCursor>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: min(320px, 100%);
}
.viewer {
  position: relative;
  width: min(320px, 100%);
  height: 200px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
}
.viewer__art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.sky { fill: color-mix(in srgb, var(--fx-surface, #fff) 88%, var(--fx-ink, #16181d)); }
.sun { fill: color-mix(in srgb, var(--fx-accent, #e5482d) 55%, var(--fx-surface, #fff)); }
.ridge-far { fill: color-mix(in srgb, var(--fx-ink, #16181d) 34%, var(--fx-surface, #fff)); }
.ridge-near { fill: color-mix(in srgb, var(--fx-ink, #16181d) 62%, var(--fx-surface, #fff)); }
.viewer__title {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  margin: 0;
  text-align: center;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  color: var(--fx-surface, #fff);
  text-shadow: 0 1px 6px rgb(0 0 0 / 0.35);
}
.viewer__zoom {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 8px 16px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
}
.viewer__zoom:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};