var e=`<script setup lang="ts">
import EdgeDockFab from './EdgeDockFab.vue'
<\/script>

<template>
  <EdgeDockFab class="demo-map" data-fx-target aria-label="在地图上定位">
    <p class="demo-map__word">地图</p>

    <button type="button" class="demo-map__icon" data-fx-dodge aria-label="图层">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
        <path d="M12 3.5 3 8l9 4.5L21 8l-9-4.5Z" />
        <path d="M3.5 12.5 12 16.8l8.5-4.3" />
        <path d="M3.5 16.8 12 21l8.5-4.2" />
      </svg>
    </button>

    <button type="button" class="demo-map__icon" data-fx-dodge aria-label="全览">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    </button>
  </EdgeDockFab>
</template>

<style scoped>
.demo-map {
  width: min(560px, 100%);
  background:
    repeating-linear-gradient(90deg, transparent 0 76px, color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent) 76px 78px),
    repeating-linear-gradient(0deg, transparent 0 64px, color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent) 64px 66px),
    linear-gradient(102deg, transparent 44%, color-mix(in srgb, var(--fx-ink, #16181d) 7%, transparent) 44% 47%, transparent 47%),
    var(--fx-surface, #fff);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px;
}
.demo-map__word {
  position: absolute;
  left: 0;
  right: 0;
  top: 40px;
  margin: 0;
  text-align: center;
  font-size: 56px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 40%, transparent);
}
.demo-map__icon {
  position: absolute;
  bottom: 22px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: color-mix(in srgb, var(--fx-surface, #fff) 82%, transparent);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent);
  cursor: pointer;
}
.demo-map__icon:nth-of-type(1) {
  right: 104px;
}
.demo-map__icon:nth-of-type(2) {
  right: 148px;
}
.demo-map__icon:hover {
  color: var(--fx-ink, #16181d);
}
.demo-map__icon:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};