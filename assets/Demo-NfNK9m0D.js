var e=`<script setup lang="ts">
import StretchArrow from './StretchArrow.vue'
<\/script>

<template>
  <nav class="fx-sa-demo" aria-label="设置">
    <a
      href="/settings/account"
      class="fx-sa-demo__row"
      data-fx-target
      @click.prevent
    >
      <svg class="fx-sa-demo__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="4" y="10" width="16" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </svg>
      <span class="fx-sa-demo__text">
        <span class="fx-sa-demo__title">账号与安全</span>
        <span class="fx-sa-demo__desc">密码、登录设备、两步验证</span>
      </span>
      <StretchArrow class="fx-sa-demo__arrow" />
    </a>
    <a href="/settings/notify" class="fx-sa-demo__row" @click.prevent>
      <svg class="fx-sa-demo__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
        <path d="M10 19a2 2 0 0 0 4 0" />
      </svg>
      <span class="fx-sa-demo__text">
        <span class="fx-sa-demo__title">消息通知</span>
        <span class="fx-sa-demo__desc">系统消息、审核进度提醒</span>
      </span>
      <StretchArrow class="fx-sa-demo__arrow" />
    </a>
  </nav>
</template>

<style scoped>
.fx-sa-demo {
  width: min(420px, 100%);
}
.fx-sa-demo__row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 12px;
  border-bottom: 1px solid var(--fx-line, #d9dce1);
  color: var(--fx-ink, #16181d);
  text-decoration: none;
}
.fx-sa-demo__row:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
  border-radius: 8px;
}
.fx-sa-demo__icon {
  flex: none;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-sa-demo__text {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.fx-sa-demo__title {
  font-size: 15px;
  font-weight: 600;
}
.fx-sa-demo__desc {
  font-size: 12px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 55%, transparent);
}
.fx-sa-demo__arrow {
  margin-left: auto;
}
</style>
`;export{e as default};