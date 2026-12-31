var e=`<script setup lang="ts">
import BarLoader from './BarLoader.vue'
<\/script>

<template>
  <div class="demo">
    <div class="panel">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5M4 19h16"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span class="text">正在上传 3 个文件</span>
      <BarLoader data-fx-target :bars="5" :height="28" :duration="1100" />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
.panel {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: min(320px, 100%);
  padding: 14px 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.06);
}
.icon {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.text {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  white-space: nowrap;
}
</style>
`;export{e as default};