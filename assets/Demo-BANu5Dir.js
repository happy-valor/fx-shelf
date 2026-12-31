var e=`<script setup lang="ts">
import BreadcrumbCollapse from './BreadcrumbCollapse.vue'

const path = ['桌面', '下载', '项目', '素材', '组件库', 'readme.md']
<\/script>

<template>
  <div class="demo">
    <div class="bar">
      <svg class="ico" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <path
          d="M2.5 5.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h6a1.5 1.5 0 0 1 1.5 1.5v6.5a1.5 1.5 0 0 1-1.5 1.5h-12a1.5 1.5 0 0 1-1.5-1.5z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linejoin="round"
        />
      </svg>
      <BreadcrumbCollapse data-fx-target :items="path" />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  overflow: hidden;
  padding: 10px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.06);
  color: var(--fx-ink, #16181d);
  font-size: 14px;
}
.ico {
  flex: none;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
</style>
`;export{e as default};