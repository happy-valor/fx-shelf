var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 验证码格数 */
    length?: number
    /** 单个格子的宽高，单位 px */
    cellSize?: number
    /** 格子之间的间距，单位 px */
    gap?: number
    /** 填满后确认动画的总时长，单位 ms */
    confirmDuration?: number
    /** 禁用输入：光标不闪烁，输入和删除均无效 */
    disabled?: boolean
  }>(),
  { length: 6, cellSize: 44, gap: 10, confirmDuration: 420, disabled: false },
)

const digits = ref<string[]>(Array(props.length).fill(''))
// 光标永远停在第一个空位；返回 -1 表示填满，此时隐藏光标
const cursorIndex = computed(() => digits.value.findIndex((d) => !d))
const full = computed(() => cursorIndex.value === -1)

let timers: number[] = []
function clearTimers() {
  timers.forEach(clearTimeout)
  timers = []
}

function push(ch: string) {
  const i = digits.value.findIndex((d) => !d)
  if (i === -1) return // 已填满时忽略多余输入，不覆盖最后一格
  digits.value[i] = ch
}

function popBack() {
  clearTimers() // 粘贴还在排队时按退格，取消尚未落格的数字
  let last = -1
  digits.value.forEach((d, i) => {
    if (d) last = i
  })
  if (last >= 0) digits.value[last] = ''
}

function onKeydown(e: KeyboardEvent) {
  if (props.disabled) return
  // 数字由这里手动收进格子里，隐藏 input 本身始终保持空，非数字直接忽略
  if (e.key.length === 1) e.preventDefault()
  if (/^\\d$/.test(e.key)) push(e.key)
  else if (e.key === 'Backspace') popBack()
}

function onPaste(e: ClipboardEvent) {
  if (props.disabled) return
  e.preventDefault()
  clearTimers()
  const free = props.length - digits.value.filter(Boolean).length
  const chars = (e.clipboardData?.getData('text') ?? '').replace(/\\D/g, '').slice(0, free)
  // 逐个落格，每个间隔 40ms，粘贴也保持逐格出现的节奏
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!
    timers.push(window.setTimeout(() => push(ch), i * 40))
  }
}

watch(
  () => props.length,
  (n) => {
    clearTimers()
    const next = Array(n).fill('')
    digits.value.forEach((d, i) => {
      if (i < n) next[i] = d
    })
    digits.value = next
  },
)

onBeforeUnmount(clearTimers)
<\/script>

<template>
  <div
    class="fx-otp"
    :class="{ 'is-confirm': full, 'is-disabled': disabled }"
    :style="{ '--cell': \`\${cellSize}px\`, '--gap': \`\${gap}px\`, '--confirm': \`\${confirmDuration}ms\` }"
    role="group"
    aria-label="验证码"
  >
    <span v-for="(d, i) in digits" :key="i" class="fx-otp__cell" aria-hidden="true">
      <span v-if="d" :key="d" class="fx-otp__digit">{{ d }}</span>
    </span>
    <span
      v-if="!disabled && !full"
      class="fx-otp__caret"
      :style="{ '--i': cursorIndex }"
      aria-hidden="true"
    ></span>
    <input
      class="fx-otp__input"
      type="text"
      inputmode="numeric"
      autocomplete="one-time-code"
      aria-label="输入验证码"
      :disabled="disabled"
      @keydown="onKeydown"
      @paste="onPaste"
    />
  </div>
</template>

<style scoped>
.fx-otp {
  position: relative;
  display: inline-flex;
  gap: var(--gap);
  max-width: 100%;
}
.fx-otp__cell {
  box-sizing: border-box;
  width: var(--cell);
  height: var(--cell);
  display: grid;
  place-items: center;
  border: 1.5px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font-size: calc(var(--cell) * 0.5);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  transition: border-color 180ms ease;
}
.fx-otp__digit {
  display: inline-block;
  animation: fx-otp-pop 120ms ease-out;
}
.fx-otp__caret {
  position: absolute;
  top: 20%;
  width: 2px;
  height: 60%;
  border-radius: 1px;
  background: var(--fx-accent, #e5482d);
  /* 格心 = 格序 ×（格宽 + 间距）+ 半个格宽，随 --i 变化由 transition 滑过去 */
  left: calc(var(--i) * (var(--cell) + var(--gap)) + (var(--cell) - 2px) / 2);
  transition: left 140ms cubic-bezier(0.2, 0.8, 0.2, 1);
  animation: fx-otp-blink 1s ease-in-out infinite;
}
.fx-otp__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  border: 0;
  padding: 0;
  background: transparent;
  opacity: 0;
  cursor: text;
}
.fx-otp__input:focus {
  outline: none;
}
.fx-otp:has(.fx-otp__input:focus-visible) {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 4px;
  border-radius: 10px;
}
.fx-otp.is-confirm .fx-otp__cell {
  border-color: var(--fx-accent, #e5482d);
}
.fx-otp.is-confirm .fx-otp__digit {
  animation: fx-otp-bounce 300ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fx-otp.is-confirm {
  animation: fx-otp-lift var(--confirm) ease-out;
}
.fx-otp.is-disabled .fx-otp__cell {
  opacity: 0.55;
}
.fx-otp.is-disabled .fx-otp__input {
  cursor: not-allowed;
}
@keyframes fx-otp-pop {
  from {
    opacity: 0;
    transform: scale(0.82);
  }
}
@keyframes fx-otp-bounce {
  0%,
  100% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.08);
  }
}
/* 默认 420ms 时，62% 处落点约 260ms：抬起 4px 再落回 */
@keyframes fx-otp-lift {
  0%,
  100% {
    transform: translateY(0);
  }
  62% {
    transform: translateY(-4px);
  }
}
@keyframes fx-otp-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-otp,
  .fx-otp__cell,
  .fx-otp__caret,
  .fx-otp__digit,
  .fx-otp.is-confirm .fx-otp__digit {
    animation: none;
    transition: none;
  }
  .fx-otp__caret {
    opacity: 1;
  }
}
</style>
`;export{e as default};