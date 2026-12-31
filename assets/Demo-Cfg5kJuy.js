var e=`<script setup lang="ts">
import LayeredShadowCard from './LayeredShadowCard.vue'
<\/script>

<template>
  <div class="demo">
    <LayeredShadowCard class="demo__card" data-fx-target tabindex="0">
      <span class="demo__icon" aria-hidden="true">
        <svg viewBox="0 0 40 48" width="40" height="48">
          <path class="page" d="M4 2h22l10 10v34H4z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          <path d="M26 2v10h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          <rect x="12" y="26" width="16" height="2.5" rx="1.25" fill="currentColor" opacity="0.55" />
          <rect x="12" y="32" width="16" height="2.5" rx="1.25" fill="currentColor" opacity="0.55" />
          <rect x="12" y="38" width="10" height="2.5" rx="1.25" fill="currentColor" opacity="0.55" />
        </svg>
      </span>
      <span class="demo__title">合同.pdf</span>
      <span class="demo__meta">2.4 MB · 已同步</span>
    </LayeredShadowCard>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 44px 16px;
  box-sizing: border-box;
}
.demo__card {
  width: min(220px, 100%);
}
.demo__card:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 4px;
}
.demo__card :deep(.fx-lsc__card) {
  padding: 20px;
  text-align: center;
}
.demo__icon {
  display: block;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
}
/* 纸面用底色调深一点点，和卡片本体区分 */
.demo__icon .page {
  fill: color-mix(in srgb, var(--fx-surface, #fff) 92%, var(--fx-ink, #16181d));
}
.demo__title {
  display: block;
  margin-top: 14px;
  font-size: 17px;
  font-weight: 600;
}
.demo__meta {
  display: block;
  margin-top: 8px;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
}
</style>
`;export{e as default};