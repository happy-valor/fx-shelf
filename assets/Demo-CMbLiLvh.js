var e=`<script setup lang="ts">
import ChromaticAberration from './ChromaticAberration.vue'
<\/script>

<template>
  <nav class="demo-nav">
    <a class="demo-nav__link" href="#">首页</a>
    <ChromaticAberration
      class="demo-nav__link demo-nav__link--focus"
      data-fx-target
      href="#"
    >更新日志</ChromaticAberration>
    <a class="demo-nav__link" href="#">账户</a>
  </nav>
</template>

<style scoped>
.demo-nav {
  display: flex;
  align-items: baseline;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px 20px;
  max-width: 100%;
}
.demo-nav__link {
  font-size: 17px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 60%, transparent);
  text-decoration: none;
}
.demo-nav__link--focus {
  font-size: 34px;
  font-weight: 700;
}
.demo-nav__link:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
</style>
`;export{e as default};