var e=`<script setup lang="ts">
import { ref } from 'vue'
import NeumorphicToggle from './NeumorphicToggle.vue'

const muted = ref(false)
<\/script>

<template>
  <div class="demo">
    <div class="clip">
      <svg class="wave" viewBox="0 0 240 48" aria-hidden="true">
        <rect
          v-for="(bar, i) in [8, 18, 30, 22, 40, 34, 46, 28, 16, 36, 44, 24, 12, 32, 42, 20, 10, 26]"
          :key="i"
          :x="6 + i * 13"
          :y="24 - bar / 2"
          width="6"
          :height="bar"
          rx="3"
          fill="currentColor"
          :opacity="muted ? 0.25 : 0.75"
        />
      </svg>
      <div class="bar">
        <span class="name">配音-最终混音.wav</span>
        <NeumorphicToggle v-model="muted" :depth="10" :radius="14" data-fx-target>
          <svg class="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 9.5h3.2L11.5 5v14L7.2 14.5H4z" fill="currentColor" />
            <path d="M15 9a4.6 4.6 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            <path v-if="muted" d="M17.5 8.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>
          <span>{{ muted ? '已静音' : '静音' }}</span>
        </NeumorphicToggle>
      </div>
    </div>
  </div>
</template>

<style scoped>
.demo {
  width: min(460px, 100%);
}
.clip {
  padding: 16px;
  border: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent);
  border-radius: 14px;
  background: color-mix(in srgb, var(--fx-surface, #fff) 60%, var(--fx-ink, #16181d) 3%);
  color: var(--fx-ink, #16181d);
}
.wave {
  display: block;
  width: 100%;
  height: 48px;
  margin-bottom: 14px;
  color: var(--fx-accent, #e5482d);
}
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.name {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.icon {
  display: block;
}
</style>
`;export{e as default};