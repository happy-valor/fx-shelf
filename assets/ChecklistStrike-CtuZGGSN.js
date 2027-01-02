var e=`<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    /** 当前待办是否完成 */
    modelValue?: boolean
    /** 待办文字 */
    label?: string
    /** 删除线画出或擦除的毫秒数 */
    duration?: number
    /** 删除线粗细，单位 px */
    strikeWidth?: number
    /** 完成态文字透明度 */
    fadeOpacity?: number
    /** 禁用时不响应点击，方框和文字保持原状态 */
    disabled?: boolean
  }>(),
  {
    modelValue: false,
    label: '买牛奶',
    duration: 360,
    strikeWidth: 2,
    fadeOpacity: 0.45,
    disabled: false,
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
<\/script>

<template>
  <button
    type="button"
    role="checkbox"
    :aria-checked="modelValue"
    class="fx-strike"
    :class="{ 'fx-strike--done': modelValue }"
    :disabled="disabled"
    :style="{
      '--fx-strike-dur': \`\${duration}ms\`,
      '--fx-strike-w': \`\${strikeWidth}px\`,
      '--fx-strike-fo': fadeOpacity,
    }"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span class="fx-strike__box" aria-hidden="true">
      <span class="fx-strike__tick" />
    </span>
    <span class="fx-strike__text">
      {{ label }}
      <!-- 线在文字 span 内 absolute 铺满，文字截断后宽度就是可见文字宽度 -->
      <span v-if="label" class="fx-strike__line" aria-hidden="true" />
    </span>
  </button>
</template>

<style scoped>
.fx-strike {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 100%;
  padding: 12px 16px;
  border: 0;
  border-radius: 10px;
  background: none;
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 18px;
  text-align: left;
  cursor: pointer;
}
.fx-strike:hover:not(:disabled) {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, transparent);
}
.fx-strike:active:not(:disabled) {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 9%, transparent);
}
.fx-strike:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-strike:disabled {
  cursor: not-allowed;
}
.fx-strike__box {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
  border: 2px solid color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-surface, #fff));
  border-radius: 5px;
  transition-property: border-color;
  transition-duration: var(--fx-strike-dur, 360ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-strike__tick {
  position: absolute;
  /* 两条边转 45 度就是对勾 */
  left: 4px;
  top: 0;
  box-sizing: content-box;
  width: 4px;
  height: 8px;
  border: solid var(--fx-accent, #e5482d);
  border-width: 0 2px 2px 0;
  transform: rotate(45deg) scale(0);
  transition-property: transform;
  transition-duration: var(--fx-strike-dur, 360ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-strike__text {
  position: relative;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  transition-property: opacity;
  transition-duration: var(--fx-strike-dur, 360ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-strike__line {
  position: absolute;
  top: 44%;
  right: 0;
  left: 0;
  height: var(--fx-strike-w, 2px);
  border-radius: calc(var(--fx-strike-w, 2px) / 2);
  background: var(--fx-accent, #e5482d);
  /* 未完成态 origin 在右端：取消时线从 1 缩到 0，视觉上向右端收掉 */
  transform: scaleX(0);
  transform-origin: right center;
  transition-property: transform;
  transition-duration: var(--fx-strike-dur, 360ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
/* 快速连点时 CSS transition 从当前进度反向，不排队不叠加 */
.fx-strike--done .fx-strike__box {
  border-color: var(--fx-accent, #e5482d);
}
.fx-strike--done .fx-strike__tick {
  transform: rotate(45deg) scale(1);
}
.fx-strike--done .fx-strike__text {
  opacity: var(--fx-strike-fo, 0.45);
}
.fx-strike--done .fx-strike__line {
  transform: scaleX(1);
  transform-origin: left center;
}
@media (prefers-reduced-motion: reduce) {
  .fx-strike__box,
  .fx-strike__tick,
  .fx-strike__text,
  .fx-strike__line {
    transition: none;
  }
}
</style>
`;export{e as default};