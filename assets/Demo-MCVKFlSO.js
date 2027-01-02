var e=`<script setup lang="ts">
import { ref } from 'vue'
import DialFab from './DialFab.vue'

const actions = ['回复', '转发', '归档', '标记', '删除']
const sel = ref(0)
<\/script>

<template>
  <div class="demo">
    <div class="mail">
      <span class="mail__dot" aria-hidden="true"></span>
      <span class="mail__text">
        <strong>四季度预算复核</strong>
        <em>来自：财务组</em>
      </span>
    </div>
    <DialFab v-model="sel" :radius="90" :items="actions" data-fx-target />
    <p class="hint">当前动作：{{ actions[sel] }}</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 8px;
  width: min(100%, 320px);
}
.mail {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: color-mix(in srgb, var(--fx-ink) 4%, var(--fx-surface));
  color: var(--fx-ink, #16181d);
}
.mail__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--fx-accent, #e5482d);
}
.mail__text {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  font-size: 13px;
}
.mail__text strong {
  font-weight: 600;
  white-space: nowrap;
}
.mail__text em {
  font-style: normal;
  color: color-mix(in srgb, var(--fx-ink) 60%, transparent);
  font-size: 12px;
  white-space: nowrap;
}
.hint {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink) 65%, transparent);
}
</style>
`;export{e as default};