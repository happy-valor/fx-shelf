var e=`<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 最大字数，决定圆环满圈对应的字符数 */
    max?: number
    /** 触发变色的比例，取值 0 到 1 */
    threshold?: number
    /** 圆环直径，单位 px */
    size?: number
    /** 圆环线宽，单位 px */
    strokeWidth?: number
    /** 弧长变化时长，单位 ms */
    transitionMs?: number
  }>(),
  { max: 140, threshold: 0.75, size: 36, strokeWidth: 3, transitionMs: 180 },
)

const text = ref('')
// 单独存计数：输入法组合期间输入框的值是中间态，环只认已提交的字数
const count = ref(0)
let composing = false

// 兜住除零与越界，属性传什么都不会算出 NaN
const maxChars = computed(() => Math.max(1, Math.floor(props.max) || 1))
const ratio = computed(() => Math.min(1, Math.max(0, props.threshold)))

const radius = computed(() => Math.max(1, props.size / 2 - props.strokeWidth / 2))
const circumference = computed(() => 2 * Math.PI * radius.value)
const progress = computed(() => Math.min(1, count.value / maxChars.value))
const warn = computed(() => progress.value >= ratio.value)
const remaining = computed(() => Math.max(0, maxChars.value - count.value))

function sync(el: HTMLInputElement) {
  // maxlength 已拦常规输入，这里兜粘贴超长：直接截断再写回
  if (el.value.length > maxChars.value) el.value = el.value.slice(0, maxChars.value)
  text.value = el.value
  if (!composing) count.value = el.value.length
}

function endComposition() {
  composing = false
  count.value = text.value.length
}
<\/script>

<template>
  <div class="fx-ccr">
    <input
      class="fx-ccr__input"
      type="text"
      :value="text"
      :maxlength="maxChars"
      placeholder="说点什么"
      @input="sync($event.target as HTMLInputElement)"
      @compositionstart="composing = true"
      @compositionend="endComposition"
    />
    <span
      class="fx-ccr__ring"
      :class="{ 'is-warn': warn }"
      :style="{ width: \`\${size}px\`, height: \`\${size}px\` }"
    >
      <svg
        class="fx-ccr__svg"
        :viewBox="\`0 0 \${size} \${size}\`"
        :width="size"
        :height="size"
        aria-hidden="true"
      >
        <circle
          class="fx-ccr__track"
          :cx="size / 2"
          :cy="size / 2"
          :r="radius"
          :stroke-width="strokeWidth"
          fill="none"
        />
        <circle
          class="fx-ccr__progress"
          :cx="size / 2"
          :cy="size / 2"
          :r="radius"
          :stroke-width="strokeWidth"
          :stroke-dasharray="\`\${circumference} \${circumference}\`"
          :stroke-dashoffset="circumference * (1 - progress)"
          :style="{ '--fx-ccr-arc-ms': \`\${transitionMs}ms\` }"
          fill="none"
          transform-origin="center"
          :transform="\`rotate(-90 \${size / 2} \${size / 2})\`"
        />
      </svg>
      <span class="fx-ccr__count" role="status" aria-live="polite">{{ remaining }}</span>
    </span>
  </div>
</template>

<style scoped>
.fx-ccr {
  position: relative;
  display: inline-block;
  width: min(300px, 100%);
}
.fx-ccr__input {
  box-sizing: border-box;
  width: 100%;
  padding: 10px calc(var(--fx-ccr-gutter, 52px)) 10px 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
}
.fx-ccr__input::placeholder {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.fx-ccr__input:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-ccr__ring {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: grid;
  place-items: center;
}
.fx-ccr__svg {
  position: absolute;
  inset: 0;
}
.fx-ccr__track {
  stroke: var(--fx-line, #d9dce1);
}
.fx-ccr__progress {
  stroke: var(--fx-accent, #e5482d);
  stroke-linecap: round;
  transition-property: stroke-dashoffset, stroke;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1), ease;
  /* 弧长按 transitionMs（内联变量传入），颜色固定 200ms */
  transition-duration: var(--fx-ccr-arc-ms, 180ms), 200ms;
}
.fx-ccr__ring.is-warn .fx-ccr__progress {
  stroke: var(--fx-ink, #16181d);
}
.fx-ccr__count {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--fx-ink, #16181d);
}
@media (prefers-reduced-motion: reduce) {
  .fx-ccr__progress {
    transition: none;
  }
}
</style>
`;export{e as default};