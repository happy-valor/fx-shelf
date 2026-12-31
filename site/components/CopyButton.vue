<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(defineProps<{ text: string; idle?: string }>(), { idle: '复制' })
const state = ref<'idle' | 'ok' | 'fail'>('idle')
let timer = 0
async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    state.value = 'ok'
  } catch {
    state.value = 'fail'
  }
  clearTimeout(timer)
  timer = window.setTimeout(() => (state.value = 'idle'), 1800)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button type="button" class="copy" :class="state" @click="copy">
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <g class="sheets"><path d="M13 6V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13H6" /><rect x="7" y="7" width="10" height="10" rx="1.5" /></g>
      <path class="tick" pathLength="1" d="m4 10.5 4 4 8-9" />
    </svg>
    <span class="words" aria-live="polite">
      <!-- 占住最宽的那句，换字时按钮不变宽 -->
      <span class="hold" aria-hidden="true">{{ idle.length > 4 ? idle : '复制失败' }}</span>
      <Transition name="roll"><span :key="state">{{ { idle, ok: '已复制', fail: '复制失败' }[state] }}</span></Transition>
    </span>
  </button>
</template>

<style scoped>
.copy {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: var(--fill);
  color: var(--fx-ink);
  font-size: 13px;
  cursor: pointer;
  transition: background 0.18s var(--ease-out), color 0.18s, transform 0.5s var(--ease-spring);
}
.copy:hover {
  background: var(--fill-2);
}
.copy:active {
  transform: scale(0.93);
  transition-duration: 0.18s, 0.18s, 0.08s;
}
.ok,
.ok:hover {
  background: var(--fx-ink);
  color: var(--page);
}
.fail {
  color: var(--fx-accent);
}
svg {
  width: 16px;
  height: 16px;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.sheets {
  transform-origin: center;
  transition: transform 0.4s var(--ease-spring), opacity 0.15s;
}
.sheets rect {
  transition: transform 0.4s var(--ease-spring);
}
.copy:hover .sheets rect {
  transform: translate(1.5px, 1.5px);
}
.ok .sheets {
  opacity: 0;
  transform: scale(0.4);
}
.tick {
  stroke-width: 2.2;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0;
}
.ok .tick {
  stroke-dashoffset: 0;
  opacity: 1;
  transition: stroke-dashoffset 0.4s var(--ease-out) 0.08s;
}
.hold {
  visibility: hidden;
}
.words {
  position: relative;
  display: grid;
  overflow: hidden;
}
.words > span {
  grid-area: 1 / 1;
  white-space: nowrap;
}
.roll-enter-active {
  transition: transform 0.45s var(--ease-out);
}
.roll-leave-active {
  transition: transform 0.2s var(--ease-in);
}
.roll-enter-from {
  transform: translateY(110%);
}
.roll-leave-to {
  transform: translateY(-110%);
}
</style>
