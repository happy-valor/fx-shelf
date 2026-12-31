var e=`<script setup lang="ts">
import TextScramble from './TextScramble.vue'
<\/script>

<template>
  <div class="demo">
    <div class="fx-editor">
      <div class="fx-editor__tabs">
        <span class="fx-editor__tab is-active">
          <svg class="fx-editor__icon" viewBox="0 0 24 24" fill="none" stroke="var(--fx-accent, #e5482d)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
            <path d="M9 13l1.5 2L9 17" />
            <path d="M13 17h3" />
          </svg>
          <TextScramble text="main.ts" data-fx-target />
        </span>
      </div>
      <div class="fx-editor__rule" aria-hidden="true"></div>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
.fx-editor {
  width: min(360px, 100%);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.12);
  overflow: hidden;
}
.fx-editor__tabs {
  display: flex;
  justify-content: center;
  padding: 18px 16px 0;
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 35%, var(--fx-surface, #fff));
}
.fx-editor__tab {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px;
  font-size: 32px;
  font-weight: 600;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, var(--fx-surface, #fff));
}
.fx-editor__tab.is-active {
  background: var(--fx-surface, #fff);
  border-radius: 10px 10px 0 0;
  color: var(--fx-ink, #16181d);
  cursor: default;
}
.fx-editor__icon {
  width: 30px;
  height: 30px;
  flex: none;
}
.fx-editor__rule {
  height: 3px;
  background: var(--fx-accent, #e5482d);
}
</style>
`;export{e as default};