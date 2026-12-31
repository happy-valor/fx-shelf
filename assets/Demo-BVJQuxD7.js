var e=`<script setup lang="ts">
import UploadProgress from './UploadProgress.vue'
<\/script>

<template>
  <div class="demo">
    <div class="card">
      <div class="card__row">
        <svg class="card__icon" aria-hidden="true" viewBox="0 0 24 24" width="26" height="26">
          <path d="M14 3 H6.5 A1.5 1.5 0 0 0 5 4.5 v15 A1.5 1.5 0 0 0 6.5 21 H17.5 A1.5 1.5 0 0 0 19 19.5 V8 Z" />
          <path d="M14 3 V8 H19" />
        </svg>
        <p class="card__name">季度财务报表.pdf</p>
      </div>
      <UploadProgress class="card__btn" data-fx-target />
      <p class="card__hint">支持 PDF，最大 10MB</p>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  width: 100%;
}
.card {
  box-sizing: border-box;
  width: min(320px, 100%);
  display: grid;
  justify-items: center;
  gap: 14px;
  padding: 20px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
}
.card__row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  max-width: 100%;
}
.card__icon path {
  fill: none;
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
  stroke-width: 1.6;
  stroke-linejoin: round;
}
.card__name {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card__btn {
  width: 100%;
  justify-content: center;
}
.card__hint {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
}
</style>
`;export{e as default};