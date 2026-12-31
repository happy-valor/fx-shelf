var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 按住到确认所需的毫秒数 */
    duration?: number
    /** 提前松手或完成后进度退回的毫秒数 */
    resetDuration?: number
    /** 确认完成后保持完成态的毫秒数 */
    completeHold?: number
    /** 进度填充方向，适配 RTL 或按钮布局 */
    fillFrom?: 'left' | 'right'
    disabled?: boolean
  }>(),
  { duration: 1200, resetDuration: 450, completeHold: 900, fillFrom: 'left', disabled: false },
)

const emit = defineEmits<{ confirm: [] }>()

const btn = ref<HTMLButtonElement>()
const bar = ref<HTMLSpanElement>()
const pressed = ref(false)
const complete = ref(false)

let phase: 'idle' | 'holding' | 'resetting' | 'complete' = 'idle'
let timer = 0
let reduced = false
let mq: MediaQueryList

// 减弱动态时把过渡时长归零，长按计时的功能仍靠定时器完整走完
function dur(ms: number) {
  return reduced ? 0 : ms
}

function setBar(scale: number, time: number, easing: string) {
  const el = bar.value
  if (!el) return
  el.style.transitionDuration = \`\${dur(time)}ms\`
  el.style.transitionTimingFunction = easing
  el.style.transform = \`scaleX(\${scale})\`
  btn.value?.style.setProperty('--t', \`\${dur(time)}ms\`)
}

// 过渡中断后从当前计算值继续，不必先把进度读回状态里
function currentScale() {
  const el = bar.value
  if (!el) return 0
  const m = getComputedStyle(el).transform
  if (m === 'none') return 0
  return Number(m.slice(m.indexOf('(') + 1, -1).split(',')[0])
}

function press() {
  if (props.disabled || phase === 'holding' || phase === 'complete') return
  const from = phase === 'resetting' ? currentScale() : 0
  // 退回途中再次按住：只补剩下那截的时间，不从 0 重来
  const time = props.duration * (1 - from)
  phase = 'holding'
  pressed.value = true
  setBar(1, time, 'linear')
  timer = window.setTimeout(finish, time)
}

function finish() {
  phase = 'complete'
  complete.value = true
  emit('confirm')
  timer = window.setTimeout(endComplete, props.completeHold)
}

function endComplete() {
  phase = 'idle'
  complete.value = false
  pressed.value = false
  setBar(0, props.resetDuration, 'ease-out')
}

function cancel() {
  if (phase !== 'holding') return
  window.clearTimeout(timer)
  phase = 'resetting'
  pressed.value = false
  setBar(0, props.resetDuration, 'ease-out')
}

function onPointerDown(e: PointerEvent) {
  if (props.disabled) return
  // 捕获指针：按住期间移出按钮进度继续，在按钮外松手也按提前松手处理
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  press()
}

function isHoldKey(key: string) {
  return key === ' ' || key === 'Spacebar' || key === 'Enter'
}

function onKeyDown(e: KeyboardEvent) {
  if (!isHoldKey(e.key) || e.repeat) return
  e.preventDefault()
  press()
}

function onKeyUp(e: KeyboardEvent) {
  if (!isHoldKey(e.key)) return
  cancel()
}

function onReduceChange() {
  reduced = mq.matches
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onReduceChange)
})

onBeforeUnmount(() => {
  window.clearTimeout(timer)
  mq?.removeEventListener('change', onReduceChange)
})
<\/script>

<template>
  <button
    ref="btn"
    type="button"
    class="fx-htc"
    :class="{ 'is-pressed': pressed, 'is-complete': complete }"
    :disabled="disabled"
    @pointerdown="onPointerDown"
    @pointerup="cancel"
    @pointercancel="cancel"
    @keydown="onKeyDown"
    @keyup="onKeyUp"
  >
    <span
      ref="bar"
      class="fx-htc__bar"
      :style="{ transformOrigin: fillFrom }"
      aria-hidden="true"
    ></span>
    <span class="fx-htc__text">
      <span class="fx-htc__label" :aria-hidden="complete ? 'true' : undefined"><slot /></span>
      <span class="fx-htc__done" :aria-hidden="complete ? undefined : 'true'">已确认</span>
    </span>
  </button>
</template>

<style scoped>
.fx-htc {
  position: relative;
  overflow: hidden;
  padding: 14px 32px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, var(--fx-surface, #fff));
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.08);
  touch-action: manipulation;
  transition-property: background-color, color, box-shadow;
  transition-duration: var(--t, 240ms);
  transition-timing-function: ease;
}
.fx-htc.is-pressed {
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  /* 外阴影换内阴影，表示被压住 */
  box-shadow: inset 0 2px 6px rgb(0 0 0 / 0.25);
}
.fx-htc__bar {
  position: absolute;
  inset: 0;
  background: var(--fx-accent, #e5482d);
  transform: scaleX(0);
  transition-property: transform;
  transition-duration: 0ms;
}
.fx-htc__text {
  position: relative;
  display: grid;
}
/* 两段文字叠在同一格，完成态只做 opacity 互换，按钮宽高不变 */
.fx-htc__label,
.fx-htc__done {
  grid-area: 1 / 1;
  transition: opacity var(--t, 240ms) ease;
}
.fx-htc__done {
  color: var(--fx-surface, #fff);
  opacity: 0;
}
.fx-htc.is-complete .fx-htc__label {
  opacity: 0;
}
.fx-htc.is-complete .fx-htc__done {
  opacity: 1;
}
.fx-htc:focus-visible {
  outline: 2px solid var(--fx-line, #d9dce1);
  outline-offset: 2px;
}
.fx-htc:disabled {
  border-color: color-mix(in srgb, var(--fx-line, #d9dce1) 70%, var(--fx-surface, #fff));
  background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff));
  color: color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-surface, #fff));
  cursor: not-allowed;
  box-shadow: none;
}
@media (prefers-reduced-motion: reduce) {
  .fx-htc,
  .fx-htc__bar,
  .fx-htc__label,
  .fx-htc__done {
    transition-duration: 0ms !important;
  }
}
</style>
`;export{e as default};