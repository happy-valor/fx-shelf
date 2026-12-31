var e=`<script setup lang="ts">
import StackCards from './StackCards.vue'

const todos = ['写周报', '评审设计稿', '回复邮件', '整理素材', '对账']
<\/script>

<template>
  <div class="demo">
    <p class="demo__label">今日待办</p>
    <StackCards :count="4" data-fx-target class="demo__stack">
      <template #card="{ id }">
        <span class="demo__text">{{ todos[id % todos.length] }}</span>
      </template>
    </StackCards>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 12px;
  width: min(300px, 100%);
}
.demo__label {
  margin: 0;
  font-size: 13px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 62%, transparent);
}
.demo__stack {
  width: 100%;
}
.demo__text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
`;export{e as default};