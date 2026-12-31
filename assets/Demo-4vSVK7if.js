var e=`<script setup lang="ts">
import DragReorder from './DragReorder.vue'
<\/script>

<template>
  <div class="demo">
    <p class="hint">按住行上下拖</p>
    <DragReorder data-fx-target :items="['整理需求', '确认方案', '安排评审']" />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  width: min(320px, 100%);
}
.hint {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
</style>
`;export{e as default};