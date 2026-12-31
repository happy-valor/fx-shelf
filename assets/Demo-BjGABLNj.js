var e=`<script setup lang="ts">
import { ref } from 'vue'
import FlipCard from './FlipCard.vue'

const done = ref(false)
<\/script>

<template>
  <FlipCard data-fx-target class="task">
    <template #front>
      <h3 class="title">设计评审</h3>
      <p class="due">今天截止</p>
    </template>
    <template #back>
      <h3 class="title title--sm">设计评审</h3>
      <p class="row"><span class="label">负责人</span><span class="who">林</span></p>
      <p class="row"><span class="label">备注</span><span>准备原型</span></p>
      <button type="button" class="finish" :disabled="done" @click="done = true">
        {{ done ? '已完成' : '完成' }}
      </button>
    </template>
  </FlipCard>
</template>

<style scoped>
.task {
  width: min(260px, 100%);
  font-size: 14px;
}
.title {
  margin: 0 0 10px;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.25;
}
.title--sm {
  font-size: 17px;
}
.due {
  display: inline-block;
  margin: 0;
  padding: 4px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, transparent);
  color: var(--fx-accent, #e5482d);
  font-size: 13px;
  font-weight: 600;
}
.row {
  display: flex;
  gap: 12px;
  margin: 0 0 8px;
}
.label {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.who {
  color: var(--fx-accent, #e5482d);
  font-weight: 600;
}
.finish {
  margin-top: 12px;
  padding: 7px 18px;
  border: 0;
  border-radius: 8px;
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.finish:disabled {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 15%, transparent);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  cursor: default;
}
</style>
`;export{e as default};