var e=`<script setup lang="ts">
import DeleteButton from './DeleteButton.vue'
<\/script>

<template>
  <div class="demo-mail">
    <div class="demo-mail__row">
      <div class="demo-mail__info">
        <span class="demo-mail__title">周报草稿</span>
        <span class="demo-mail__meta">12-30 09:12</span>
      </div>
      <DeleteButton class="demo-mail__del" data-fx-target />
    </div>
  </div>
</template>

<style scoped>
.demo-mail {
  display: grid;
  place-items: center;
  width: min(340px, 100%);
}
/* 行宽贴合内容：标题、时间、按钮拢成一组，整组落在卡片正中 */
.demo-mail__row {
  display: flex;
  align-items: center;
  gap: 16px;
  width: max-content;
  max-width: 100%;
  padding: 22px 24px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
}
.demo-mail__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.demo-mail__title {
  font-size: 17px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
  white-space: nowrap;
}
.demo-mail__meta {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  white-space: nowrap;
}
/* 按钮用 em 内边距，示例里放大字号它就跟着变大 */
.demo-mail__del {
  font-size: 19px;
}
</style>
`;export{e as default};