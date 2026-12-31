var e=`<script setup lang="ts">
import SlidingTabs from './SlidingTabs.vue'
<\/script>

<template>
  <div class="demo">
    <SlidingTabs>
      <template #tabs>
        <button type="button" class="demo__tab" data-fx-tab>账户</button>
        <button type="button" class="demo__tab" data-fx-tab>外观</button>
        <button type="button" class="demo__tab" data-fx-tab data-fx-target>通知</button>
      </template>
      <template #panels>
        <div class="demo__panel" data-fx-panel>当前：账户</div>
        <div class="demo__panel" data-fx-panel>当前：外观</div>
        <div class="demo__panel" data-fx-panel>当前：通知</div>
      </template>
    </SlidingTabs>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  max-width: 100%;
  font-size: 16px;
}
.demo__tab {
  padding: 10px 14px;
  border: 0;
  background: none;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.demo__tab:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
  border-radius: 6px;
}
.demo__panel {
  padding: 22px 4px 6px;
  color: var(--fx-ink, #16181d);
  font-size: 15px;
  white-space: nowrap;
}
</style>
`;export{e as default};