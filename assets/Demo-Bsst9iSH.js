var e=`<script setup lang="ts">
import TooltipFollow from './TooltipFollow.vue'
<\/script>

<template>
  <div class="demo">
    <TooltipFollow data-fx-target>
      <div class="bar">
        <button type="button" class="bar__btn" data-tip="复制文稿链接">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
        </button>
        <button type="button" class="bar__btn" data-tip="分享到协作群">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="6" cy="12" r="2.6" />
            <circle cx="17.5" cy="5.5" r="2.6" />
            <circle cx="17.5" cy="18.5" r="2.6" />
            <path d="M8.4 10.8 15.2 6.8M8.4 13.2l6.8 4" />
          </svg>
        </button>
        <button type="button" class="bar__btn" data-tip="下载为 PDF">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4v10m0 0 4-4m-4 4-4-4" />
            <path d="M4 19h16" />
          </svg>
        </button>
      </div>
    </TooltipFollow>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  align-items: center;
  /* 提示框在工具栏上方出现，留出净空免得被展示台裁掉 */
  padding-top: 48px;
}
.bar {
  display: flex;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px color-mix(in srgb, var(--fx-ink, #16181d) 12%, transparent);
}
.bar__btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--fx-ink, #16181d);
  cursor: pointer;
  transition-property: background-color;
  transition-duration: 0.15s;
}
.bar__btn:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent);
}
.bar__btn:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.bar__btn svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
`;export{e as default};