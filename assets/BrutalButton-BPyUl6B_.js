var e=`<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CSSProperties } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 悬停时按钮本体向左上抬起的距离（px） */
    liftDistance?: number
    /** 静止时硬阴影相对按钮的右下偏移（px） */
    shadowOffset?: number
    /** 按钮粗边框宽度（px） */
    borderWidth?: number
    /** 抬起、压回和恢复的过渡时长（ms） */
    duration?: number
  }>(),
  { liftDistance: 6, shadowOffset: 8, borderWidth: 3, duration: 180 },
)

const pressed = ref(false)

const vars = computed(
  () =>
    ({
      '--fx-b-lift': \`\${props.liftDistance}px\`,
      '--fx-b-off': \`\${props.shadowOffset}px\`,
      '--fx-b-bw': \`\${props.borderWidth}px\`,
      '--fx-b-dur': \`\${props.duration}ms\`,
    }) as CSSProperties,
)

// 部分浏览器 Enter 不进 :active，用 keydown/keyup 补出压回状态；Space 走同一路径
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') pressed.value = true
}
function onKeyup(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') pressed.value = false
}
<\/script>

<template>
  <!-- 阴影挂在不动的外层上：抬起时只有本体走，阴影留在原地，露出才会变厚 -->
  <span class="fx-brutal" :style="vars">
    <button
      type="button"
      class="fx-brutal__btn"
      :class="{ 'fx-brutal__btn--pressed': pressed }"
      @keydown="onKeydown"
      @keyup="onKeyup"
      @blur="pressed = false"
    >
      <slot />
    </button>
  </span>
</template>

<style scoped>
.fx-brutal {
  /* 预留 shadowOffset + liftDistance，抬起和阴影都不会被裁切 */
  --fx-b-pad: calc(var(--fx-b-off, 8px) + var(--fx-b-lift, 6px));
  position: relative;
  display: inline-block;
  padding: var(--fx-b-pad);
}
.fx-brutal::before {
  content: '';
  position: absolute;
  inset: var(--fx-b-pad);
  border-radius: 4px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 70%, var(--fx-surface, #fff));
  transform: translate(var(--fx-b-off, 8px), var(--fx-b-off, 8px));
  transition-property: transform;
  transition-duration: var(--fx-b-dur, 180ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-brutal__btn {
  position: relative;
  padding: 14px 28px;
  border: var(--fx-b-bw, 3px) solid var(--fx-ink, #16181d);
  border-radius: 4px;
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  transform: translate(0, 0);
  transition-property: transform;
  transition-duration: var(--fx-b-dur, 180ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
/* 悬停判定放在外层：本体移开后指针仍在外层内，不会在边缘抖出 hover 闪烁 */
@media (hover: hover) {
  .fx-brutal:hover:has(.fx-brutal__btn:not(:disabled)) .fx-brutal__btn {
    transform: translate(
      calc(-1 * var(--fx-b-lift, 6px)),
      calc(-1 * var(--fx-b-lift, 6px))
    );
  }
}
/* 键盘焦点与悬停共用抬起状态 */
.fx-brutal__btn:focus-visible:not(:disabled) {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
  transform: translate(
    calc(-1 * var(--fx-b-lift, 6px)),
    calc(-1 * var(--fx-b-lift, 6px))
  );
}
/* 压回：本体回到原位，阴影塌到 0 被本体盖住；:has() 抬到与悬停同权重，写在之后覆盖悬停 */
.fx-brutal:has(.fx-brutal__btn:active:not(:disabled)) .fx-brutal__btn,
.fx-brutal:has(.fx-brutal__btn--pressed:not(:disabled)) .fx-brutal__btn {
  transform: translate(0, 0);
}
.fx-brutal:has(.fx-brutal__btn:active)::before,
.fx-brutal:has(.fx-brutal__btn--pressed)::before {
  transform: translate(0, 0);
}
/* 禁用：不响应任何状态，阴影停在静止位 */
.fx-brutal__btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  /* 取消本体位移，只留阴影偏移的切换 */
  .fx-brutal__btn,
  .fx-brutal:hover:has(.fx-brutal__btn:not(:disabled)) .fx-brutal__btn,
  .fx-brutal__btn:focus-visible:not(:disabled),
  .fx-brutal__btn:active:not(:disabled),
  .fx-brutal__btn.fx-brutal__btn--pressed {
    transform: translate(0, 0);
  }
  .fx-brutal::before {
    transition: none;
  }
}
</style>
`;export{e as default};