var e=`<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import TimelinePulse from './TimelinePulse.vue'

const states = ['online', 'away', 'busy', 'offline'] as const
const labels = { online: '在线', away: '离开', busy: '忙碌', offline: '离线' }
const index = ref(0)

// 每 5 秒换一次状态，模拟真实在线状态的更新节奏
const timer = window.setInterval(() => {
  index.value = (index.value + 1) % states.length
}, 5000)

onBeforeUnmount(() => window.clearInterval(timer))
<\/script>

<template>
  <div class="demo">
    <TimelinePulse
      :state="states[index]"
      :size="20"
      :pulse-distance="26"
      class="dot"
      data-fx-target
    />
    <span class="label">{{ labels[states[index]!] }}</span>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: 100%;
}
.dot {
  flex: none;
}
.label {
  font-size: 44px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
  line-height: 1;
}
</style>
`;export{e as default};