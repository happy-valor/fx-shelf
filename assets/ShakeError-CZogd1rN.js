var e=`<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 最大水平抖动距离，单位 px */
    shakeDistance?: number
    /** 抖动总时长，单位 ms */
    shakeDuration?: number
    /** 校验失败时显示的原因文字 */
    errorText?: string
    /** 输入时是否自动清除错误状态 */
    clearOnInput?: boolean
  }>(),
  { shakeDistance: 8, shakeDuration: 360, errorText: '邮箱格式不正确', clearOnInput: true },
)

const field = ref<HTMLDivElement>()
const email = ref('')
const error = ref(false)

function submit() {
  const valid = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.value.trim())
  error.value = !valid
  if (!valid) playShake()
}

function playShake() {
  // JS 驱动的重新播放也要听系统的「减弱动态效果」，这时只显示错误原因
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = field.value
  if (!el) return
  // 输入框很窄时把幅度压到宽度的 10%，免得抖出界
  el.style.setProperty('--fx-shake-d', \`\${Math.min(props.shakeDistance, el.offsetWidth * 0.1)}px\`)
  el.style.setProperty('--fx-shake-t', \`\${props.shakeDuration}ms\`)
  el.classList.remove('fx-shake__field--run')
  // 强制回流：同名动画才会从 x=0 重新播，而不是接着旧进度
  void el.offsetWidth
  el.classList.add('fx-shake__field--run')
}

function onInput() {
  if (props.clearOnInput) error.value = false
}

defineExpose({ submit })
<\/script>

<template>
  <div class="fx-shake" :class="{ 'fx-shake--error': error }">
    <div ref="field" class="fx-shake__field">
      <input
        v-model="email"
        class="fx-shake__input"
        type="email"
        placeholder="输入邮箱地址"
        autocomplete="email"
        @input="onInput"
      />
    </div>
    <p class="fx-shake__error" :aria-hidden="error ? 'false' : 'true'">{{ errorText }}</p>
  </div>
</template>

<style scoped>
.fx-shake {
  width: 100%;
  max-width: 100%;
}
.fx-shake__field {
  display: flex;
  border-bottom: 2px solid var(--fx-line, #d9dce1);
  transition: border-color 120ms ease-out;
}
.fx-shake--error .fx-shake__field {
  border-color: var(--fx-accent, #e5482d);
}
.fx-shake__input {
  flex: 1;
  min-width: 0;
  padding: 10px 2px;
  border: 0;
  background: transparent;
  color: var(--fx-ink, #16181d);
  font: inherit;
}
.fx-shake__input::placeholder {
  color: color-mix(in oklab, var(--fx-ink, #16181d) 50%, transparent);
}
.fx-shake__input:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-shake__field--run {
  animation: fx-shake-run var(--fx-shake-t, 360ms) both;
}
@keyframes fx-shake-run {
  0% {
    transform: translateX(0);
    animation-timing-function: cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }
  20% {
    transform: translateX(calc(var(--fx-shake-d, 8px) * -1));
    animation-timing-function: cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }
  40% {
    transform: translateX(calc(var(--fx-shake-d, 8px) * 0.75));
    animation-timing-function: cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }
  60% {
    transform: translateX(calc(var(--fx-shake-d, 8px) * -0.5));
    animation-timing-function: cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }
  80% {
    transform: translateX(calc(var(--fx-shake-d, 8px) * 0.25));
    animation-timing-function: cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }
  100% {
    transform: translateX(0);
  }
}
.fx-shake__error {
  /* 占好位置，错误出现时布局不跳；长文字换行不撑破 */
  min-height: 1.4em;
  margin: 6px 0 0;
  color: var(--fx-ink, #16181d);
  font-size: 13px;
  line-height: 1.4;
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity 120ms ease-out,
    transform 120ms ease-out;
}
.fx-shake--error .fx-shake__error {
  /* 进场用动画从下方 6px 起步；重复提交时类名不变，不会重播淡入 */
  animation: fx-shake-in 180ms ease-out both;
}
@keyframes fx-shake-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-shake__field {
    transition: none;
  }
  .fx-shake__field--run {
    animation: none;
  }
  .fx-shake__error {
    transition: none;
  }
  .fx-shake--error .fx-shake__error {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
</style>
`;export{e as default};