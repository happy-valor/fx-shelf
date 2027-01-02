var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 默认状态显示的文字 */
    label?: string
    /** 第一次点击后进入待确认状态显示的文字 */
    confirmLabel?: string
    /** 确认删除后短暂显示的文字 */
    doneLabel?: string
    /** 打开后未确认时，自动恢复默认的等待毫秒数 */
    confirmTimeout?: number
    /** 主动画时长毫秒数，其他子动画按它缩放 */
    duration?: number
    /** 禁用按钮：不响应点击，图标文字用线条色，无动画 */
    disabled?: boolean
  }>(),
  { label: '删除', confirmLabel: '确认删除', doneLabel: '已删除', confirmTimeout: 3000, duration: 260, disabled: false },
)

type Phase = 'idle' | 'pending' | 'closing' | 'confirming' | 'done'
const phase = ref<Phase>('idle')
const strikeFaded = ref(false)

// 定时器下限防止盖子动画没播完就自动收回去
const waitOpen = computed(() => Math.max(props.confirmTimeout, props.duration * 2))
const shown = computed(() => {
  if (phase.value === 'pending' || phase.value === 'closing') return props.confirmLabel
  if (phase.value === 'done') return props.doneLabel
  return props.label
})
const labels = computed(() => [props.label, props.confirmLabel, props.doneLabel])

let openTimer = 0
let settleTimer = 0
function clearTimers() {
  clearTimeout(openTimer)
  clearTimeout(settleTimer)
}

function autoClose() {
  phase.value = 'closing'
  settleTimer = window.setTimeout(() => (phase.value = 'idle'), Math.round(props.duration * 0.85))
}

function confirm() {
  phase.value = 'confirming'
  strikeFaded.value = false
  settleTimer = window.setTimeout(() => {
    phase.value = 'done'
    // 删除线画完 duration、停 240ms 再淡出；900ms 后整个按钮回默认
    settleTimer = window.setTimeout(() => (strikeFaded.value = true), props.duration + 240)
    openTimer = window.setTimeout(() => (phase.value = 'idle'), 900)
  }, Math.round(props.duration * 0.7))
}

function onClick() {
  if (props.disabled) return
  // confirming / done 期间忽略点击，防重复触发
  if (phase.value === 'idle' || phase.value === 'closing') {
    clearTimers()
    phase.value = 'pending'
    openTimer = window.setTimeout(autoClose, waitOpen.value)
  } else if (phase.value === 'pending') {
    clearTimers()
    confirm()
  }
}

onBeforeUnmount(clearTimers)
<\/script>

<template>
  <button
    type="button"
    class="fx-del"
    :class="\`is-\${phase}\`"
    :disabled="disabled"
    :style="{ '--dur': \`\${duration}ms\` }"
    @click="onClick"
  >
    <span class="fx-del__icon" aria-hidden="true">
      <span class="fx-del__lid"></span>
      <span class="fx-del__bin"></span>
      <span class="fx-del__strike" :class="{ 'is-fade': strikeFaded }"></span>
    </span>
    <span class="fx-del__slot">
      <!-- 三个标签都占一格撑住宽度，切换时按钮不跳 -->
      <span v-for="t in labels" :key="t" class="fx-del__ghost" aria-hidden="true">{{ t }}</span>
      <Transition enter-active-class="fx-del__tx-in" leave-active-class="fx-del__tx-out">
        <span class="fx-del__text" :key="shown">{{ shown }}</span>
      </Transition>
    </span>
  </button>
</template>

<style scoped>
.fx-del {
  display: inline-flex;
  align-items: center;
  gap: 0.6em;
  padding: 0.75em 1.2em;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-weight: 600;
  line-height: 1.3;
  cursor: pointer;
  transition: color var(--dur) ease-out, border-color var(--dur) ease-out, background-color var(--dur) ease-out;
}
.fx-del:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-del:disabled {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 32%, var(--fx-surface, #fff));
  border-color: var(--fx-line, #d9dce1);
  background: var(--fx-surface, #fff);
  cursor: not-allowed;
}

.fx-del__icon {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
}
.fx-del__lid {
  position: absolute;
  top: 4px;
  left: 1px;
  right: 1px;
  height: 2px;
  border-radius: 1px;
  background: currentColor;
  transform-origin: left center;
  transition: transform var(--dur) cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fx-del__lid::before {
  content: '';
  position: absolute;
  top: -3px;
  left: 50%;
  transform: translateX(-50%);
  width: 6px;
  height: 2px;
  border-radius: 1px;
  background: currentColor;
}
.fx-del__bin {
  position: absolute;
  top: 6px;
  left: 2px;
  right: 2px;
  bottom: 0;
  border: 2px solid currentColor;
  border-top: 0;
  border-radius: 0 0 3px 3px;
  transform-origin: 50% 100%;
}
.fx-del__strike {
  position: absolute;
  top: 13px;
  left: 0;
  right: 0;
  height: 2px;
  border-radius: 1px;
  background: var(--fx-accent, #e5482d);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform var(--dur) cubic-bezier(0.2, 0, 0.2, 1), opacity 180ms ease-out;
}
.fx-del__strike.is-fade {
  opacity: 0;
}

.fx-del__slot {
  display: grid;
}
.fx-del__slot > * {
  grid-area: 1 / 1;
  text-align: center;
}
.fx-del__ghost {
  visibility: hidden;
}

.fx-del.is-pending {
  color: var(--fx-accent, #e5482d);
  border-color: var(--fx-accent, #e5482d);
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 10%, var(--fx-surface, #fff));
}
.fx-del.is-pending .fx-del__lid {
  transform: translateY(-2px) rotate(-26deg);
}
.fx-del.is-pending .fx-del__bin {
  animation: fx-del-dip var(--dur) ease-out;
}
.fx-del.is-closing .fx-del__lid {
  transform: rotate(0deg);
  transition-duration: calc(var(--dur) * 0.85);
  transition-timing-function: ease-in;
}
.fx-del.is-confirming .fx-del__lid {
  transform: rotate(0deg);
  transition-duration: calc(var(--dur) * 0.7);
  transition-timing-function: cubic-bezier(0.2, 0, 0.2, 1);
}
.fx-del.is-confirming .fx-del__bin {
  animation: fx-del-squash calc(var(--dur) * 0.7) ease-out;
}
.fx-del.is-done .fx-del__strike {
  transform: scaleX(1);
}

.fx-del__tx-in { animation: fx-del-in calc(var(--dur) * 0.7) ease-out both; }
.fx-del__tx-out { animation: fx-del-out calc(var(--dur) * 0.7) ease-out both; }
@keyframes fx-del-in { from { opacity: 0; transform: translateY(4px); } }
@keyframes fx-del-out { to { opacity: 0; transform: translateY(-4px); } }
@keyframes fx-del-dip { 45% { transform: translateY(2px); } }
@keyframes fx-del-squash { 45% { transform: scaleY(0.94); } }

@media (prefers-reduced-motion: reduce) {
  .fx-del, .fx-del__lid, .fx-del__strike { transition: none; }
  .fx-del__bin, .fx-del.is-pending .fx-del__bin, .fx-del.is-confirming .fx-del__bin { animation: none; }
  .fx-del__tx-in, .fx-del__tx-out { animation: none; }
}
</style>
`;export{e as default};