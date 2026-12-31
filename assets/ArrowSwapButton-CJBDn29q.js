var e=`<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 箭头进出按钮的水平距离，单位 px */
    travelDistance?: number
    /** 一次箭头替换动画时长，单位 ms */
    duration?: number
    /** 箭头进出的缓动曲线 */
    easing?: string
    /** hover 时按钮文字向反方向让位的距离，单位 px */
    labelShift?: number
    /** 禁用按钮，不响应 hover */
    disabled?: boolean
  }>(),
  {
    travelDistance: 24,
    duration: 260,
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    labelShift: 3,
    disabled: false,
  },
)

const root = ref<HTMLButtonElement>()
// 减弱动态下跳过“把淡出的旧箭头挪回左侧”的编排，位移和过渡由 CSS 媒体查询关掉
let reduced = false
onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

function onEnter(e: PointerEvent) {
  // 触摸设备没有稳定 hover，保持默认状态
  if (props.disabled || e.pointerType === 'touch') return
  const el = root.value
  if (!el) return
  el.classList.remove('is-leave', 'is-armed')
  el.classList.add('is-hover')
}

function onLeave() {
  const el = root.value
  if (!el || !el.classList.contains('is-hover')) return
  el.classList.remove('is-hover')
  el.classList.add('is-leave')
  if (reduced) return
  // 旧箭头此刻停在右侧且已全透明，先无过渡地挪回左侧再过渡进来，看不见跳变；
  // transition 本身会从当前 transform 继续，所以快速反复 hover 不排队、不跳
  el.classList.add('is-armed')
  void el.offsetWidth // 强制回流，让 -travel 成为下一段过渡的起点
  el.classList.remove('is-armed')
}
<\/script>

<template>
  <button
    ref="root"
    type="button"
    class="fx-asb"
    :disabled="disabled"
    :style="{
      '--fx-asb-t': \`\${travelDistance}px\`,
      '--fx-asb-d': \`\${duration}ms\`,
      '--fx-asb-e': easing,
      '--fx-asb-s': \`\${labelShift}px\`,
    }"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
  >
    <span class="fx-asb__label"><slot /></span>
    <span class="fx-asb__arrows" aria-hidden="true">
      <svg
        class="fx-asb__arrow fx-asb__arrow--old"
        viewBox="0 0 20 14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2 7h15M12.5 2.5L17.5 7l-5 4.5" />
      </svg>
      <svg
        class="fx-asb__arrow fx-asb__arrow--new"
        viewBox="0 0 20 14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2 7h15M12.5 2.5L17.5 7l-5 4.5" />
      </svg>
    </span>
  </button>
</template>

<style scoped>
.fx-asb {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  max-width: 100%;
  padding: 15px 30px;
  border: 0;
  border-radius: 12px;
  background: var(--fx-ink, #16181d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  /* 箭头超出按钮边界时被裁剪，不撑开按钮 */
  overflow: hidden;
}
.fx-asb__label {
  white-space: nowrap;
}
.fx-asb__arrows {
  position: relative;
  flex: none;
  width: 20px;
  height: 14px;
}
.fx-asb__arrow {
  position: absolute;
  inset: 0;
  color: var(--fx-accent, #e5482d);
  transition:
    transform var(--fx-asb-d, 260ms) var(--fx-asb-e, cubic-bezier(0.2, 0.8, 0.2, 1)),
    opacity var(--fx-asb-d, 260ms) var(--fx-asb-e, cubic-bezier(0.2, 0.8, 0.2, 1));
}
.fx-asb__arrow--new {
  transform: translateX(calc(-1 * var(--fx-asb-t, 24px)));
  opacity: 0;
}
.fx-asb.is-hover .fx-asb__arrow--old {
  transform: translateX(var(--fx-asb-t, 24px));
  opacity: 0;
}
.fx-asb.is-hover .fx-asb__arrow--new {
  transform: none;
  opacity: 1;
}
.fx-asb.is-hover .fx-asb__label {
  animation: fx-asb-nudge var(--fx-asb-d, 260ms) var(--fx-asb-e, cubic-bezier(0.2, 0.8, 0.2, 1));
}
.fx-asb.is-leave .fx-asb__arrow--old {
  transform: none;
  opacity: 1;
}
.fx-asb.is-leave .fx-asb__arrow--new {
  transform: translateX(var(--fx-asb-t, 24px));
  opacity: 0;
}
.fx-asb.is-armed .fx-asb__arrow--old {
  transform: translateX(calc(-1 * var(--fx-asb-t, 24px)));
  opacity: 0;
  transition: none;
}
@keyframes fx-asb-nudge {
  40% {
    transform: translateX(calc(-1 * var(--fx-asb-s, 3px)));
  }
}
.fx-asb:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-asb:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .fx-asb__arrow,
  .fx-asb__label {
    transition: none;
    animation: none;
  }
  .fx-asb__arrow--new,
  .fx-asb.is-hover .fx-asb__arrow--old,
  .fx-asb.is-leave .fx-asb__arrow--new,
  .fx-asb.is-armed .fx-asb__arrow--old {
    transform: none;
  }
}
</style>
`;export{e as default};