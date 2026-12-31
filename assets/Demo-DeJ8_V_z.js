var e=`<script setup lang="ts">
import PopoverOrigin from './PopoverOrigin.vue'
<\/script>

<template>
  <div class="demo">
    <div class="row">
      <span class="name">季度预算表.xlsx</span>
      <PopoverOrigin data-fx-target>
        <span class="more">更多</span>
        <template #menu>
          <button type="button" class="mi">重命名</button>
          <button type="button" class="mi">移动到…</button>
          <button type="button" class="mi mi--danger">删除</button>
        </template>
      </PopoverOrigin>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
.row {
  display: flex;
  align-items: center;
  gap: 16px;
  width: min(340px, 100%);
  padding: 12px 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px color-mix(in srgb, var(--fx-ink, #16181d) 12%, transparent);
}
.name {
  flex: 1;
  min-width: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.more {
  font-size: 16px;
  font-weight: 600;
}
.mi {
  display: block;
  width: 100%;
  padding: 9px 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 15px;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.15s;
}
.mi:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 8%, var(--fx-surface, #fff));
}
.mi:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
}
/* 危险项用强调色文字，不引入第二种彩色 */
.mi--danger {
  color: var(--fx-accent, #e5482d);
}
</style>
`;export{e as default};