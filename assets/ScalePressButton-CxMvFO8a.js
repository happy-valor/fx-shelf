var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 按下时按钮缩放到原尺寸的倍数，小于 1 */
    scaleDown?: number
    /** 松开回弹时短暂超过原尺寸的倍数 */
    reboundOvershoot?: number
    /** 对勾显示后保持多少毫秒再恢复 */
    successHold?: number
    /** 保存成功后是否自动恢复为文字按钮 */
    autoReset?: boolean
    /** 禁用后不响应按下和点击 */
    disabled?: boolean
  }>(),
  { scaleDown: 0.94, reboundOvershoot: 1.04, successHold: 1200, autoReset: true, disabled: false },
)

const root = ref<HTMLButtonElement>()
const phase = ref<'idle' | 'saving' | 'done'>('idle')
const pressed = ref(false)
const rebounding = ref(false)
const returning = ref(false)

let reduced = false
let mq: MediaQueryList
let textWidth = 0
let frame = 0
const timers: number[] = []

function later(ms: number, fn: () => void) {
  timers.push(window.setTimeout(fn, ms))
}

function onDown() {
  if (props.disabled || phase.value !== 'idle') return
  pressed.value = true
  rebounding.value = false
}

function onUp() {
  if (!pressed.value) return
  pressed.value = false
  rebounding.value = !reduced
}

function startSave() {
  const el = root.value!
  if (phase.value === 'idle') {
    textWidth = el.offsetWidth
    // auto 宽度没法做过渡，先把手测出的文字宽度写死
    el.style.width = \`\${textWidth}px\`
  }
  returning.value = false
  phase.value = 'saving'
  void el.offsetWidth
  const circle = el.offsetHeight
  if (reduced) {
    el.style.width = \`\${circle}px\`
  } else {
    // 隔一帧再改宽度，让上面写死的文字宽度先生效，宽度过渡才有起点
    frame = requestAnimationFrame(() => {
      el.style.width = \`\${circle}px\`
    })
  }
  later(300, () => {
    phase.value = 'done'
  })
  if (props.autoReset) later(300 + props.successHold, reset)
}

function reset() {
  const el = root.value!
  phase.value = 'idle'
  returning.value = true
  el.style.width = \`\${textWidth}px\`
  later(320, () => {
    returning.value = false
    el.style.width = ''
  })
}

function onClick() {
  if (props.disabled) return
  // 保存中不重复触发；autoReset 为 false 停在成功态时允许再点一次
  if (phase.value !== 'idle' && !(phase.value === 'done' && !props.autoReset)) return
  startSave()
}

function onMotionChange(e: MediaQueryListEvent) {
  reduced = e.matches
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMotionChange)
})

onBeforeUnmount(() => {
  mq?.removeEventListener('change', onMotionChange)
  cancelAnimationFrame(frame)
  timers.forEach(clearTimeout)
})
<\/script>

<template>
  <button
    ref="root"
    type="button"
    class="fx-sp"
    :class="{
      'fx-sp--pressed': pressed,
      'fx-sp--rebound': rebounding,
      'fx-sp--saving': phase !== 'idle',
      'fx-sp--done': phase === 'done',
      'fx-sp--back': returning,
    }"
    :style="{ '--sp-down': String(scaleDown), '--sp-over': String(reboundOvershoot) }"
    :disabled="disabled"
    @pointerdown="onDown"
    @pointerup="onUp"
    @pointercancel="onUp"
    @pointerleave="onUp"
    @animationend="rebounding = false"
    @click="onClick"
  >
    <span class="fx-sp__label">保存</span>
    <svg
      class="fx-sp__check"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M5 13l4 4L19 8" />
    </svg>
  </button>
</template>

<style scoped>
.fx-sp {
  position: relative;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 56px;
  min-width: 96px;
  max-width: 100%;
  padding: 0 36px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 6px 16px color-mix(in srgb, var(--fx-ink, #16181d) 14%, transparent);
  transition:
    width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 0.12s ease-out,
    box-shadow 0.12s ease-out;
}
.fx-sp--back {
  transition-duration: 0.32s;
}
.fx-sp--pressed {
  transform: scale(var(--sp-down, 0.94));
  box-shadow:
    0 2px 6px color-mix(in srgb, var(--fx-ink, #16181d) 6%, transparent),
    inset 0 2px 6px color-mix(in srgb, var(--fx-ink, #16181d) 12%, transparent);
}
.fx-sp--rebound {
  animation: fx-sp-rebound 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes fx-sp-rebound {
  0% {
    transform: scale(var(--sp-down, 0.94));
  }
  55% {
    transform: scale(var(--sp-over, 1.04));
  }
  100% {
    transform: scale(1);
  }
}
.fx-sp__label {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition:
    opacity 0.2s ease-out,
    transform 0.2s ease-out;
}
.fx-sp--saving .fx-sp__label {
  opacity: 0;
  transform: scale(0.8);
  transition:
    opacity 0.18s ease-in,
    transform 0.18s ease-in;
}
.fx-sp__check {
  position: absolute;
  width: 26px;
  height: 26px;
  color: var(--fx-accent, #e5482d);
  opacity: 0;
  transform: scale(0.8);
  pointer-events: none;
  transition:
    opacity 0.15s ease-in,
    transform 0.15s ease-in;
}
.fx-sp--done .fx-sp__check {
  opacity: 1;
  animation: fx-sp-check-in 0.24s ease-out both;
}
@keyframes fx-sp-check-in {
  from {
    opacity: 0;
    transform: scale(0.6) rotate(-10deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(0);
  }
}
.fx-sp:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-sp:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}
@media (prefers-reduced-motion: reduce) {
  .fx-sp,
  .fx-sp__label,
  .fx-sp__check {
    transition: none;
    animation: none;
  }
  .fx-sp--pressed {
    transform: none;
  }
}
</style>
`;export{e as default};