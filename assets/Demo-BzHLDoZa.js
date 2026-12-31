var e=`<script setup lang="ts">
import { ref } from 'vue'
import NavSlideIndicator from './NavSlideIndicator.vue'

const tabs = ['概览', '订单', '客户', '报表']
const active = ref('订单')
<\/script>

<template>
  <div class="demo">
    <div class="demo__bar">
      <NavSlideIndicator v-model:active="active">
        <button
          v-for="tab in tabs"
          :key="tab"
          type="button"
          class="demo__tab"
          :class="{ 'demo__tab--on': active === tab }"
          :data-fx-item="tab"
          data-fx-target
        >
          {{ tab }}
        </button>
      </NavSlideIndicator>
    </div>
    <p class="demo__hint">当前页面：{{ active }}</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: start;
  gap: 14px;
  max-width: 100%;
}
.demo__bar {
  border-bottom: 1px solid var(--fx-line, #d9dce1);
  max-width: 100%;
}
.demo__tab {
  padding: 8px 14px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.demo__tab--on {
  color: var(--fx-accent, #e5482d);
}
.demo__tab:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
  border-radius: 4px;
}
.demo__hint {
  margin: 0;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};