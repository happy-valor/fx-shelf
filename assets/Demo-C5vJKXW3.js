var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import VoiceWave from './VoiceWave.vue'

const paused = ref(false)
const secs = ref(12)
const time = computed(() => \`\${String(Math.floor(secs.value / 60)).padStart(2, '0')}:\${String(secs.value % 60).padStart(2, '0')}\`)
let timer = 0
onMounted(() => {
  // 减弱动态时画面保持静止，秒数也不走
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = window.setInterval(() => !paused.value && secs.value++, 1000)
})
onBeforeUnmount(() => window.clearInterval(timer))
<\/script>

<template>
  <div class="demo">
    <div class="rec">
      <VoiceWave class="rec__wave" data-fx-target :paused="paused" />
      <p class="rec__status">{{ \`\${paused ? '已暂停' : '正在录音'} \${time}\` }}</p>
    </div>
    <button type="button" @click="paused = !paused">{{ paused ? '继续录音' : '暂停' }}</button>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  width: min(260px, 100%);
}
.rec {
  box-sizing: border-box;
  width: 100%;
  padding: 16px 16px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.08);
}
.rec__wave {
  height: 96px;
}
.rec__status {
  margin: 6px 0 0;
  text-align: center;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-variant-numeric: tabular-nums;
}
button {
  padding: 9px 22px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
  transition: background-color 0.2s ease;
}
button:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff));
}
button:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};