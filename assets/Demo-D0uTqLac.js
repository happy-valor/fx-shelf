var e=`<script setup lang="ts">
import HalftoneDots from './HalftoneDots.vue'
<\/script>

<template>
  <div class="demo" data-fx-target>
    <HalftoneDots :spacing="18" :influence-radius="120" />
    <div class="card">
      <h1 class="card__title">外观</h1>
      <p class="card__hint">移动指针查看网点</p>
    </div>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(560px, 100%);
  height: 280px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  overflow: hidden;
}
.card {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 22px 34px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  /* 半透明底让背后的网点透出来，移动时差别一眼可见 */
  background: color-mix(in srgb, var(--fx-surface, #fff) 72%, transparent);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.08);
}
.card__title {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
}
.card__hint {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};