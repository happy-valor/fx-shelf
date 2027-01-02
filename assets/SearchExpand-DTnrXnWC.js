var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 展开后搜索框总宽度，单位 px；容器不够宽时自动收窄 */
    expandedWidth?: number
    /** 展开动画时长，单位 ms；收起自动缩短为 0.85 倍 */
    duration?: number
    /** 失焦且无内容时是否自动收起 */
    closeOnBlur?: boolean
    /** 输入框占位文字 */
    placeholder?: string
    /** 禁用：不展开、不可输入 */
    disabled?: boolean
  }>(),
  { expandedWidth: 280, duration: 360, closeOnBlur: true, placeholder: '搜索', disabled: false },
)

const root = ref<HTMLElement>()
const inputEl = ref<HTMLInputElement>()
const expanded = ref(false)
const focused = ref(false)
const avail = ref(0)
let observer: ResizeObserver | undefined
let focusTimer: ReturnType<typeof setTimeout> | undefined

// 容器以中心为轴向两侧展开，放大镜始终钉在框内左侧，
// 屏幕上的位移就来自容器变宽，中断动画时也自然从当前位置继续
const boxWidth = computed(() => {
  const limit = avail.value ? avail.value - 16 : props.expandedWidth
  return Math.max(120, Math.min(props.expandedWidth, limit))
})

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function clearTimer() {
  clearTimeout(focusTimer)
  focusTimer = undefined
}

function open() {
  if (props.disabled || expanded.value) return
  expanded.value = true
  clearTimer()
  if (document.activeElement === inputEl.value) return
  // 展开完成后才聚焦，光标才会在稳定的框里闪烁；减弱动态时立刻聚焦
  const wait = reduced() ? 0 : props.duration
  focusTimer = setTimeout(() => {
    focusTimer = undefined
    if (expanded.value) inputEl.value?.focus()
  }, wait)
}

function close() {
  if (!expanded.value) return
  expanded.value = false
  clearTimer()
  if (document.activeElement === inputEl.value) inputEl.value?.blur()
}

function onIconClick() {
  if (props.disabled) return
  if (expanded.value) close()
  else open()
}

// 收起态放大镜铺满整圆，点哪儿都算；展开后点空白处不动作
function onBoxClick() {
  if (!props.disabled && !expanded.value) open()
}

function onFocus() {
  focused.value = true
  // Tab 直接走到隐藏输入框时也要展开，不能出现「有焦点看不见」
  if (!expanded.value) open()
}

function onBlur() {
  focused.value = false
  if (props.closeOnBlur && !inputEl.value?.value) close()
}

onMounted(() => {
  observer = new ResizeObserver(() => (avail.value = root.value?.clientWidth ?? 0))
  if (root.value) observer.observe(root.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimer()
})
<\/script>

<template>
  <div ref="root" class="fx-search" :class="{ 'fx-search--open': expanded, 'fx-search--focus': focused }">
    <div
      class="fx-search__box"
      :style="{
        width: (expanded ? boxWidth : 44) + 'px',
        '--open': duration + 'ms',
        '--close': Math.round(duration * 0.85) + 'ms',
      }"
      @click="onBoxClick"
    >
      <button
        type="button"
        class="fx-search__icon"
        :disabled="disabled"
        :aria-label="placeholder"
        :aria-expanded="expanded"
        @click="onIconClick"
      >
        <span class="fx-search__lens" aria-hidden="true"></span>
        <span class="fx-search__handle" aria-hidden="true"></span>
      </button>
      <input
        ref="inputEl"
        class="fx-search__input"
        type="text"
        :placeholder="placeholder"
        :aria-label="placeholder"
        :disabled="disabled"
        @focus="onFocus"
        @blur="onBlur"
      />
    </div>
  </div>
</template>

<style scoped>
.fx-search {
  display: flex;
  justify-content: center;
  width: 100%;
}
.fx-search__box {
  position: relative;
  display: flex;
  align-items: center;
  height: 44px;
  padding-left: 44px;
  box-sizing: border-box;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  user-select: none;
  transition-property: width, border-radius, background-color, border-color;
  transition-duration: var(--close, 306ms);
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
.fx-search--open .fx-search__box {
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  cursor: default;
  transition-duration: var(--open, 360ms);
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-search--open.fx-search--focus .fx-search__box {
  border-color: var(--fx-accent, #e5482d);
}
.fx-search__box:has(.fx-search__icon:disabled) {
  cursor: not-allowed;
}
.fx-search__icon {
  position: absolute;
  top: 0;
  left: 0;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.fx-search__icon:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -4px;
  border-radius: 50%;
}
.fx-search__lens {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 14px;
  height: 14px;
  margin: -7px 0 0 -7px;
  border: 1.5px solid var(--fx-ink, #16181d);
  border-radius: 50%;
}
.fx-search__handle {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 1.5px;
  margin: 4px 0 0 4px;
  border-radius: 1px;
  background: var(--fx-ink, #16181d);
  transform: rotate(45deg);
  transform-origin: left center;
}
.fx-search__icon:disabled .fx-search__lens {
  border-color: var(--fx-line, #d9dce1);
}
.fx-search__icon:disabled .fx-search__handle {
  background: var(--fx-line, #d9dce1);
}
.fx-search__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0 14px 0 4px;
  border: 0;
  background: transparent;
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: inherit;
  opacity: 0;
  transform: translateX(12px);
  transition-property: opacity, transform;
  transition-duration: 120ms;
  transition-timing-function: ease-out;
}
.fx-search--open .fx-search__input {
  opacity: 1;
  transform: none;
  transition-duration: 220ms;
  transition-delay: 80ms;
}
/* 焦点由外框变色表示，里面不再套一个方框 */
.fx-search__input:focus-visible {
  outline: none;
}
.fx-search__input::placeholder {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .fx-search__box,
  .fx-search__input {
    transition-duration: 1ms;
    transition-delay: 0ms;
  }
}
</style>
`;export{e as default};