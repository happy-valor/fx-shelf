var e=`<script setup lang="ts">
import CursorTrail from './CursorTrail.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <CursorTrail>
      <p class="demo__hint">移动鼠标</p>
    </CursorTrail>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(560px, 100%);
  height: 300px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px;
  /* 浅网格纹理：文字色淡线铺满，不抢中央文字 */
  background:
    repeating-linear-gradient(
      0deg,
      color-mix(in srgb, var(--fx-ink, #16181d) 4%, transparent) 0 1px,
      transparent 1px 24px
    ),
    repeating-linear-gradient(
      90deg,
      color-mix(in srgb, var(--fx-ink, #16181d) 4%, transparent) 0 1px,
      transparent 1px 24px
    ),
    var(--fx-surface, #fff);
}
.demo :deep(.fx-trail) {
  position: absolute;
  inset: 0;
}
.demo__hint {
  display: grid;
  place-items: center;
  height: 100%;
  margin: 0;
  font-size: 15px;
  letter-spacing: 0.1em;
  /* 次要文字用文字色 65% */
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};