var e=`<script setup lang="ts">
import SwipeActions from './SwipeActions.vue'
<\/script>

<template>
  <div class="demo">
    <SwipeActions data-fx-target class="mail">
      <div class="mail__body">
        <span class="mail__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6" />
            <path d="M3.5 7.5 12 13l8.5-5.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
        </span>
        <span class="mail__text">
          <strong>项目周报 · 今天 09:12</strong>
          <em>本周里程碑全部完成，下周进入联调。</em>
        </span>
      </div>
      <template #actions>
        <button type="button" class="mail__act">归档</button>
        <button type="button" class="mail__act mail__act--del">删除</button>
      </template>
    </SwipeActions>
    <p class="demo__hint">按住向左拖，或按左方向键</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  width: min(560px, 100%);
}
.mail {
  width: min(320px, 100%);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgb(0 0 0 / 6%);
}
.mail__body {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
}
.mail__mark {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: color-mix(in oklab, var(--fx-accent, #e5482d) 12%, var(--fx-surface, #fff));
  color: var(--fx-accent, #e5482d);
  flex: none;
}
.mail__text {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.mail__text strong {
  font-size: 16px;
  color: var(--fx-ink, #16181d);
}
.mail__text em {
  font-style: normal;
  font-size: 13px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 62%, transparent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mail__act {
  border: 0;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  color: var(--fx-surface, #fff);
  background: color-mix(in oklab, var(--fx-ink, #16181d) 78%, transparent);
  cursor: pointer;
  scale: 1;
  transition-property: scale, background-color;
  transition-duration: 0.15s;
}
.mail__act--del {
  background: var(--fx-accent, #e5482d);
}
.mail__act:active {
  scale: 0.96;
}
.mail__act:focus-visible {
  outline: 2px solid var(--fx-surface, #fff);
  outline-offset: -4px;
}
.demo__hint {
  margin: 0;
  font-size: 13px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 62%, transparent);
}
</style>
`;export{e as default};