var e=`<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 边框粗细，决定粗野感强度 */
    borderWidth?: number
    /** 硬阴影偏移量，也决定按下时表面压到阴影上的距离 */
    shadowOffset?: number
    /** 悬停时按钮表面离开阴影的位移量 */
    liftOffset?: number
    /** 状态切换时长，单位毫秒 */
    duration?: number
    /** 状态切换曲线 */
    easing?: string
    disabled?: boolean
  }>(),
  { borderWidth: 3, shadowOffset: 8, liftOffset: 6, duration: 160, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', disabled: false },
)

// Enter 不会让按钮进入 :active，键盘按下态只能自己标；Space 和 pointerdown 走 :active
const pressed = ref(false)

function onKeyDown(e: KeyboardEvent) {
  if (props.disabled || e.repeat) return
  if (e.key === 'Enter' || e.key === ' ') pressed.value = true
}
function endPress() {
  pressed.value = false
}
<\/script>

<template>
  <span
    class="fx-brutal"
    :class="{ 'is-pressed': pressed }"
    :style="{
      '--bw': \`\${borderWidth}px\`,
      '--off': \`\${shadowOffset}px\`,
      '--lift': \`\${liftOffset}px\`,
      '--dur': \`\${duration}ms\`,
      '--ease': easing,
    }"
  >
    <span class="fx-brutal__inner">
      <button
        type="button"
        class="fx-brutal__btn"
        :disabled="disabled"
        @keydown="onKeyDown"
        @keyup="endPress"
        @blur="endPress"
      >
        <slot />
      </button>
      <!-- 阴影做成独立元素才能留在原地；排在按钮后面，让 :hover + 兄弟选择器能同时改它 -->
      <span class="fx-brutal__shadow" aria-hidden="true"></span>
    </span>
  </span>
</template>

<style scoped>
.fx-brutal {
  display: inline-block;
  max-width: 100%;
  /* 给抬起和阴影留出布局空间，阴影不会被容器裁剪（本组件不设 overflow:hidden） */
  padding: var(--lift) calc(var(--lift) + var(--off)) calc(var(--lift) + var(--off)) var(--lift);
}
.fx-brutal__inner {
  position: relative;
  display: inline-block;
  max-width: 100%;
}
.fx-brutal__btn {
  position: relative;
  z-index: 1;
  min-width: 5em;
  max-width: 100%;
  padding: 0.8em 1.6em;
  border: var(--bw) solid var(--fx-ink, #16181d);
  border-radius: 0;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  transform: translate(0, 0);
  transition: transform var(--dur) var(--ease);
}
.fx-brutal__shadow {
  position: absolute;
  inset: 0;
  background: var(--fx-ink, #16181d);
  transform: translate(var(--off), var(--off));
}
.fx-brutal__btn:hover:not(:disabled),
.fx-brutal__btn:focus-visible:not(:disabled) {
  transform: translate(calc(-1 * var(--lift)), calc(-1 * var(--lift)));
}
.fx-brutal__btn:active:not(:disabled),
.is-pressed .fx-brutal__btn:not(:disabled) {
  transform: translate(var(--off), var(--off));
}
.fx-brutal__btn:focus-visible {
  outline: 2px dashed var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-brutal__btn:disabled {
  cursor: not-allowed;
  border-color: color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent);
}
.fx-brutal__btn:disabled + .fx-brutal__shadow {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 25%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  /* 位移全部取消，状态差别改由阴影自己让位/收回来表达 */
  .fx-brutal__btn {
    transition: none;
  }
  .fx-brutal__btn:hover:not(:disabled),
  .fx-brutal__btn:focus-visible:not(:disabled),
  .fx-brutal__btn:active:not(:disabled),
  .is-pressed .fx-brutal__btn:not(:disabled) {
    transform: none;
  }
  .fx-brutal__shadow {
    transition: transform var(--dur) var(--ease);
  }
  .fx-brutal__btn:hover:not(:disabled) + .fx-brutal__shadow,
  .fx-brutal__btn:focus-visible:not(:disabled) + .fx-brutal__shadow {
    transform: translate(calc(var(--off) + var(--lift)), calc(var(--off) + var(--lift)));
  }
  .fx-brutal__btn:active:not(:disabled) + .fx-brutal__shadow,
  .is-pressed .fx-brutal__shadow {
    transform: translate(0, 0);
  }
}
</style>
`;export{e as default};