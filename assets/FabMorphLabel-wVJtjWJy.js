var e=`<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 展开后显示的文字标签 */
    label?: string
    /** 圆形按钮直径和药丸高度，单位 px */
    size?: number
    /** 展开成药丸形后的总宽度，单位 px */
    expandedWidth?: number
    /** 一次展开或收回的总动画时长，单位 ms */
    duration?: number
  }>(),
  { label: '新建', size: 56, expandedWidth: 160, duration: 320 },
)

// idle 是从未展开过（标签待命位置偏右 12px），collapsed 是收回后（标签停在偏右 8px）
const state = ref<'idle' | 'expanded' | 'collapsed'>('idle')

function toggle() {
  state.value = state.value === 'expanded' ? 'collapsed' : 'expanded'
}

// 窄于 size + 48 时按最小可容纳处理；CSS min() 再兜住视口宽 - 32，不用监听 resize
const cssVars = computed(() => ({
  '--fx-fab-size': \`\${props.size}px\`,
  '--fx-fab-ew': \`min(\${Math.max(props.expandedWidth, props.size + 48)}px, calc(100vw - 32px))\`,
  '--fx-fab-dur': \`\${props.duration}ms\`,
}))
<\/script>

<template>
  <!-- 展开和收回的过渡参数分别写在两个状态类上：中途再点时浏览器按新状态
       的 transition 从当前宽度/位置反向过渡，不需要 JS 补间，也不会排队 -->
  <button
    type="button"
    class="fx-fab"
    :class="\`is-\${state}\`"
    :style="cssVars"
    :aria-expanded="state === 'expanded'"
    :aria-label="label || '新建'"
    @click="toggle"
  >
    <span class="fx-fab__icon" aria-hidden="true">
      <span class="fx-fab__bar fx-fab__bar--h"></span>
      <span class="fx-fab__bar fx-fab__bar--v"></span>
    </span>
    <span class="fx-fab__label">{{ label }}</span>
  </button>
</template>

<style scoped>
.fx-fab {
  --fx-fab-isz: calc(var(--fx-fab-size) * 0.4);
  --fx-fab-pad: calc(var(--fx-fab-size) * 0.28);
  position: relative;
  width: var(--fx-fab-size);
  height: var(--fx-fab-size);
  padding: 0;
  border: 0;
  border-radius: calc(var(--fx-fab-size) / 2);
  background: var(--fx-accent, #e5482d);
  box-shadow: 0 6px 18px color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent);
  font: inherit;
  cursor: pointer;
  transition-property: width;
  transition-duration: calc(var(--fx-fab-dur) * 0.65);
  transition-delay: calc(var(--fx-fab-dur) * 0.35);
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
.fx-fab.is-expanded {
  width: var(--fx-fab-ew);
  transition-duration: var(--fx-fab-dur);
  transition-delay: 0s;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-fab:hover:not(:disabled) {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 88%, var(--fx-ink, #16181d));
}
.fx-fab:active:not(:disabled) {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 76%, var(--fx-ink, #16181d));
}
.fx-fab:disabled {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 30%, var(--fx-accent, #e5482d));
  cursor: not-allowed;
}
.fx-fab:focus-visible {
  outline: 2px solid var(--fx-line, #d9dce1);
  outline-offset: 2px;
}
.fx-fab__icon {
  position: absolute;
  left: var(--fx-fab-pad);
  top: 50%;
  width: var(--fx-fab-isz);
  height: var(--fx-fab-isz);
  /* 贴在左内边距处，收起时向右平移到圆心，展开时滑回原位 */
  transform: translate(calc((var(--fx-fab-size) - var(--fx-fab-isz)) / 2 - var(--fx-fab-pad)), -50%);
  transition-property: transform;
  transition-duration: calc(var(--fx-fab-dur) * 0.65);
  transition-delay: calc(var(--fx-fab-dur) * 0.35);
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
.fx-fab.is-expanded .fx-fab__icon {
  transform: translate(0, -50%);
  transition-duration: var(--fx-fab-dur);
  transition-delay: 0s;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-fab__bar {
  position: absolute;
  background: var(--fx-ink, #16181d);
  border-radius: 2px;
}
.fx-fab__bar--h {
  left: 0;
  right: 0;
  top: 50%;
  height: max(2px, calc(var(--fx-fab-isz) * 0.1));
  transform: translateY(-50%);
}
.fx-fab__bar--v {
  top: 0;
  bottom: 0;
  left: 50%;
  width: max(2px, calc(var(--fx-fab-isz) * 0.1));
  transform: translateX(-50%);
}
.fx-fab__label {
  position: absolute;
  right: var(--fx-fab-pad);
  top: 50%;
  max-width: calc(var(--fx-fab-ew) - var(--fx-fab-pad) * 2 - var(--fx-fab-isz) - 12px);
  color: var(--fx-ink, #16181d);
  font-size: calc(var(--fx-fab-size) * 0.32);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0;
  transform: translate(12px, -50%);
  transition-property: opacity, transform;
  transition-duration: calc(var(--fx-fab-dur) * 0.35), calc(var(--fx-fab-dur) * 0.35);
  transition-timing-function: cubic-bezier(0.4, 0, 1, 1);
}
.fx-fab.is-collapsed .fx-fab__label {
  transform: translate(8px, -50%);
}
.fx-fab.is-expanded .fx-fab__label {
  opacity: 1;
  transform: translate(0, -50%);
  transition-duration: calc(var(--fx-fab-dur) * 0.55), calc(var(--fx-fab-dur) * 0.55);
  transition-delay: calc(var(--fx-fab-dur) * 0.35);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-fab,
  .fx-fab__icon,
  .fx-fab__label {
    transition: none;
  }
}
</style>
`;export{e as default};