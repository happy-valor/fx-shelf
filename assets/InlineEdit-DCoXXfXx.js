var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前可编辑文本；保存后通过 update:modelValue 回传新文本 */
    modelValue?: string
    /** 文本为空时显示的占位文字 */
    placeholder?: string
    /** 文字与输入框互换的动画时长，单位毫秒 */
    transitionDuration?: number
    /** 保存成功后底色闪动的淡出时长，单位毫秒 */
    flashDuration?: number
    /** 输入框展开后的最小宽度，单位像素 */
    minWidth?: number
  }>(),
  { modelValue: '', placeholder: '点击编辑', transitionDuration: 220, flashDuration: 420, minWidth: 160 },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const textEl = ref<HTMLButtonElement>()
const inputEl = ref<HTMLInputElement>()
// closing 期间输入框正在收缩，open / closing 都忽略新的打开点击，防止状态错乱
const state = ref<'idle' | 'open' | 'closing'>('idle')
const draft = ref('')
const expanded = ref(false)
const entering = ref(false)
const flashKey = ref(0)
const startW = ref(0)
const targetW = ref(0)
const closeW = ref(0)
let timer = 0

// 退场比展开略短，观感上文字先走、框子后到
const fadeOut = () => Math.round(props.transitionDuration * 0.82)
const fadeIn = () => Math.round(props.transitionDuration * 0.9)

function reduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const cssVars = computed(() => ({
  '--fx-ie-dur': \`\${props.transitionDuration}ms\`,
  '--fx-ie-fade': \`\${fadeOut()}ms\`,
  '--fx-ie-enter': \`\${fadeIn()}ms\`,
  '--fx-ie-flash': \`\${props.flashDuration}ms\`,
}))

// 收起时收缩回新文本的宽度，展开时到文本宽 + 24px，且不小于 minWidth
const inputW = computed(() =>
  state.value === 'closing' ? closeW.value : expanded.value ? targetW.value : startW.value,
)

function open() {
  if (state.value !== 'idle' || !textEl.value) return
  startW.value = textEl.value.offsetWidth
  targetW.value = Math.max(startW.value + 24, props.minWidth)
  draft.value = props.modelValue
  expanded.value = false
  state.value = 'open'
  nextTick(() => {
    expanded.value = true
    if (reduced()) {
      inputEl.value?.focus()
    } else {
      // 展开动画走完再聚焦，避免光标在收缩过程中乱跳
      timer = window.setTimeout(() => inputEl.value?.focus(), props.transitionDuration)
    }
  })
}

function commit(save: boolean) {
  if (state.value !== 'open') return
  const value = save ? draft.value : props.modelValue
  // 取消（save=false）时值不变，天然不闪底色；空文本保存也一样
  const changed = save && value !== props.modelValue
  if (changed) emit('update:modelValue', value)
  state.value = 'closing'
  window.clearTimeout(timer)
  nextTick(() => {
    // 新文本已经渲染，量它的宽度作为输入框收缩的终点
    closeW.value = textEl.value?.offsetWidth ?? 0
    if (changed) flashKey.value += 1
    timer = window.setTimeout(
      () => {
        state.value = 'idle'
        entering.value = true
        timer = window.setTimeout(() => (entering.value = false), fadeIn())
      },
      reduced() ? 0 : fadeOut(),
    )
  })
}

onBeforeUnmount(() => window.clearTimeout(timer))
<\/script>

<template>
  <span
    class="fx-ie"
    :class="{ 'is-editing': state !== 'idle', 'is-closing': state === 'closing' }"
    :style="cssVars"
    @click="open"
  >
    <button
      ref="textEl"
      type="button"
      class="fx-ie__text"
      :class="{ 'is-empty': !modelValue, 'is-entering': entering }"
    >{{ modelValue || placeholder }}</button>
    <input
      v-if="state !== 'idle'"
      ref="inputEl"
      v-model="draft"
      class="fx-ie__input"
      :style="{ width: \`\${inputW}px\` }"
      :placeholder="placeholder"
      @keydown.enter.prevent="commit(true)"
      @keydown.esc="commit(false)"
      @blur="commit(true)"
    />
    <span class="fx-ie__bar" aria-hidden="true"></span>
    <span v-if="flashKey" :key="flashKey" class="fx-ie__flash" aria-hidden="true"></span>
  </span>
</template>

<style scoped>
.fx-ie {
  display: inline-grid;
  position: relative;
  max-width: 100%;
  vertical-align: top;
  padding-bottom: 4px;
  line-height: 1.5;
}
.fx-ie__text,
.fx-ie__input {
  grid-area: 1 / 1;
  min-width: 0;
  max-width: 100%;
  font: inherit;
  line-height: 1.5;
  box-sizing: border-box;
}
.fx-ie__text {
  justify-self: start;
  padding: 0;
  border: 0;
  background: none;
  color: var(--fx-ink, #16181d);
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: opacity var(--fx-ie-fade) ease, transform var(--fx-ie-fade) ease;
}
.fx-ie__text.is-empty {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent);
}
.fx-ie.is-editing .fx-ie__text {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
.fx-ie__text.is-entering {
  animation: fx-ie-text-in var(--fx-ie-enter) ease-out both;
}
.fx-ie__text:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-ie__input {
  height: 1.5em;
  padding: 0 4px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 4px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  transition: width var(--fx-ie-dur) cubic-bezier(0.2, 0.8, 0.2, 1), opacity var(--fx-ie-dur) ease;
}
.fx-ie.is-closing .fx-ie__input {
  opacity: 0;
  transition-duration: var(--fx-ie-fade);
}
.fx-ie__bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--fx-line, #d9dce1);
  transition: background-color var(--fx-ie-dur) ease, height var(--fx-ie-dur) ease;
}
.fx-ie__bar::after {
  content: '';
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.25s ease;
}
.fx-ie:hover:not(.is-editing) .fx-ie__bar::after {
  transform: scaleX(1);
}
.fx-ie.is-editing .fx-ie__bar {
  height: 2px;
  background: var(--fx-accent, #e5482d);
}
.fx-ie__flash {
  position: absolute;
  inset: -2px -8px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 18%, transparent);
  animation: fx-ie-flash var(--fx-ie-flash) ease-out forwards;
  pointer-events: none;
}
@keyframes fx-ie-text-in {
  from {
    opacity: 0;
    transform: translateY(4px) scale(0.98);
  }
}
@keyframes fx-ie-flash {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-ie__text,
  .fx-ie__input,
  .fx-ie__bar,
  .fx-ie__bar::after {
    transition: none;
  }
  .fx-ie.is-editing .fx-ie__text {
    transform: none;
  }
  .fx-ie__text.is-entering {
    animation: none;
  }
  .fx-ie__flash {
    animation: none;
    opacity: 0;
  }
}
</style>
`;export{e as default};