var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 点击后进度从 0% 到 100% 的模拟时长，单位 ms */
    duration?: number
    /** 对勾完成状态停留时间，单位 ms */
    completeHold?: number
    /** 对勾后按钮恢复原状的过渡时长，单位 ms */
    resetDelay?: number
    /** 是否禁用点击 */
    disabled?: boolean
  }>(),
  { duration: 1800, completeHold: 900, resetDelay: 400, disabled: false },
)

type Phase = 'idle' | 'fold' | 'progress' | 'complete' | 'done' | 'fade' | 'reset'
const phase = ref<Phase>('idle')
const root = ref<HTMLButtonElement>()
let timers: number[] = []
let frame = 0
let naturalWidth = 0

// 文字只在折叠前和恢复时可见，中间过程全靠形状表达状态
const labelGone = computed(() => phase.value !== 'idle' && phase.value !== 'reset')
const trackShown = computed(() => phase.value === 'progress')
const checkDrawn = computed(() => phase.value === 'done' || phase.value === 'fade')

function after(ms: number, fn: () => void) {
  timers.push(window.setTimeout(fn, Math.max(ms, 0)))
}

function clearAll() {
  timers.forEach(clearTimeout)
  timers = []
  cancelAnimationFrame(frame)
}

function start() {
  const el = root.value
  if (!el || props.disabled || phase.value !== 'idle') return
  naturalWidth = el.offsetWidth
  el.style.width = \`\${naturalWidth}px\`
  phase.value = 'fold'
  // 先把当前宽度写成像素值，下一帧再换成目标宽度，收缩才是过渡而不是从 auto 跳变
  frame = requestAnimationFrame(() => {
    el.style.width = 'min(160px, max(120px, 100%))'
  })
  after(260, () => {
    if (props.duration <= 0) {
      complete()
      return
    }
    phase.value = 'progress'
    after(props.duration + 120, complete)
  })
}

function complete() {
  const el = root.value
  if (!el) return
  phase.value = 'complete'
  el.style.width = '40px'
  after(400, () => {
    phase.value = 'done'
    after(360 + props.completeHold, () => {
      phase.value = 'fade'
      after(160, reset)
    })
  })
}

function reset() {
  const el = root.value
  if (!el) return
  phase.value = 'reset'
  el.style.width = \`\${naturalWidth}px\`
  after(Math.max(props.resetDelay, 220), () => {
    phase.value = 'idle'
    el.style.width = ''
  })
}

onBeforeUnmount(clearAll)
<\/script>

<template>
  <button
    ref="root"
    type="button"
    class="fx-up"
    :data-phase="phase"
    :disabled="disabled"
    :aria-busy="phase !== 'idle'"
    :style="{ '--fx-up-dur': \`\${duration}ms\`, '--fx-up-reset': \`\${resetDelay}ms\` }"
    @click="start"
  >
    <span class="fx-up__label" :class="{ 'is-gone': labelGone }"><slot>上传附件</slot></span>
    <span class="fx-up__track" :class="{ 'is-shown': trackShown }" aria-hidden="true">
      <span class="fx-up__fill" />
    </span>
    <!-- pathLength=100 把路径归一化，描边动画不用 JS 量真实长度 -->
    <svg class="fx-up__check" :class="{ 'is-drawn': checkDrawn }" aria-hidden="true" viewBox="0 0 24 24" width="22" height="22">
      <path d="M5.5 12.5 L10 17 L18.5 8" pathLength="100" />
    </svg>
  </button>
</template>

<style scoped>
.fx-up {
  position: relative;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  height: 40px;
  min-width: 40px;
  max-width: 100%;
  padding: 0 18px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.fx-up:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--fx-line, #d9dce1) 55%, var(--fx-ink, #16181d));
  background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff));
}
.fx-up:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-up:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
/* 文字是按钮里唯一占位的元素，宽度由它撑出来；收缩时先省略号再淡出 */
.fx-up__label {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 1;
  transform: translateY(0);
  transition: opacity 0.22s ease-out, transform 0.22s ease-out;
}
.fx-up__label.is-gone {
  opacity: 0;
  transform: translateY(-4px);
  transition: opacity 0.22s ease-in, transform 0.22s ease-in;
}
.fx-up__track {
  position: absolute;
  left: 16px;
  right: 16px;
  top: 50%;
  height: 4px;
  transform: translateY(-50%);
  border-radius: 2px;
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 65%, transparent);
  opacity: 0;
  transition: opacity 0.18s ease;
}
.fx-up__track.is-shown {
  opacity: 1;
}
.fx-up__fill {
  display: block;
  width: 0;
  height: 100%;
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
  transition: width var(--fx-up-dur, 1800ms) cubic-bezier(0.16, 1, 0.3, 1);
}
.fx-up__track.is-shown .fx-up__fill {
  width: 100%;
}
.fx-up__check {
  position: absolute;
  left: 50%;
  top: 50%;
  margin: -11px 0 0 -11px;
  opacity: 0;
  transition: opacity 0.16s ease;
}
.fx-up__check path {
  fill: none;
  stroke: var(--fx-accent, #e5482d);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 100;
  stroke-dashoffset: 100;
  transition: stroke-dashoffset 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-up__check.is-drawn {
  opacity: 1;
}
.fx-up__check.is-drawn path {
  stroke-dashoffset: 0;
}
.fx-up[data-phase='fold'] {
  border-radius: 20px;
  transition: width 0.26s cubic-bezier(0.2, 0, 0, 1), border-radius 0.26s cubic-bezier(0.2, 0, 0, 1);
}
.fx-up[data-phase='progress'],
.fx-up[data-phase='complete'],
.fx-up[data-phase='done'],
.fx-up[data-phase='fade'] {
  border-radius: 20px;
}
.fx-up[data-phase='complete'] {
  transition: width 0.4s cubic-bezier(0.2, 0, 0, 1);
}
.fx-up[data-phase='reset'] {
  transition:
    width var(--fx-up-reset, 400ms) cubic-bezier(0.4, 0, 0.2, 1),
    border-radius var(--fx-up-reset, 400ms) cubic-bezier(0.4, 0, 0.2, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-up,
  .fx-up[data-phase],
  .fx-up__label,
  .fx-up__track,
  .fx-up__check,
  .fx-up__check path {
    transition: none;
  }
}
</style>
`;export{e as default};