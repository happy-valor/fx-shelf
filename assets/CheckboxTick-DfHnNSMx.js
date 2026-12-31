var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 是否选中，配合 v-model 使用 */
    modelValue?: boolean
    /** 方框边长，单位 px；边框圆角、对勾线宽按它等比缩放 */
    size?: number
    /** 状态切换动画总时长，单位 ms；对勾绘制时长按 2:3 从里面分摊 */
    duration?: number
    /** 禁用状态，禁用时点击无效、不播放动画并降低对比度 */
    disabled?: boolean
  }>(),
  { modelValue: false, size: 20, duration: 180, disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const box = ref<HTMLSpanElement>()
const reduceMotion = ref(false)
let popTimer = 0

// 方框内缩由 JS 分两段驱动，得在挂载后才读 matchMedia
onMounted(() => {
  reduceMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

// 选中时先画对勾留时间回弹，取消时先收对勾；单位 ms
const tickDuration = computed(() =>
  Math.round(props.modelValue ? (props.duration * 2) / 3 : (props.duration * 5) / 9),
)

watch(
  () => props.modelValue,
  () => {
    const el = box.value
    if (!el || props.disabled || reduceMotion.value) return
    // 压下去再弹回；连续点击时 clearTimeout 后从当前 scale 继续过渡，不排队
    clearTimeout(popTimer)
    const half = Math.round(props.duration / 2)
    el.style.transitionDuration = \`\${half}ms\`
    el.style.setProperty('--pop', '0.94')
    popTimer = window.setTimeout(() => {
      el.style.setProperty('--pop', '1')
    }, half)
  },
)

function onChange(e: Event) {
  emit('update:modelValue', (e.target as HTMLInputElement).checked)
}

onBeforeUnmount(() => clearTimeout(popTimer))
<\/script>

<template>
  <label class="fx-check" :class="{ 'fx-check--disabled': disabled }" :style="{ '--box': \`\${size}px\` }">
    <span class="fx-check__cell">
      <!-- 原生 input 保持可聚焦、可键盘操作，视觉全靠旁边的方框层 -->
      <input
        type="checkbox"
        class="fx-check__input"
        :checked="modelValue"
        :disabled="disabled"
        @change="onChange"
      />
      <span ref="box" class="fx-check__box" aria-hidden="true">
        <svg class="fx-check__svg" viewBox="0 0 24 24">
          <!-- 路径顺序即绘制顺序：左下短边起笔，右上长边收笔 -->
          <path
            class="fx-check__tick"
            d="M5 12.5 L10.5 18 L19 6.5"
            pathLength="100"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
            :style="{
              strokeDashoffset: modelValue ? 0 : 100,
              '--tick-dur': \`\${tickDuration}ms\`,
              '--tick-ease': modelValue ? 'ease-out' : 'ease-in',
            }"
          />
        </svg>
      </span>
    </span>
    <span class="fx-check__text"><slot /></span>
  </label>
</template>

<style scoped>
.fx-check {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 10px;
  max-width: 100%;
  color: var(--fx-ink, #16181d);
  cursor: pointer;
}
.fx-check__cell {
  position: relative;
  /* 占一行高，方框在文字第一行内垂直居中，标签换行也不跟着掉 */
  width: var(--box);
  height: 1.5em;
}
.fx-check__input {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: var(--box);
  height: var(--box);
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.fx-check__box {
  position: absolute;
  top: 50%;
  left: 50%;
  /* --pop 由 JS 改，缩放走自定义属性，避免覆盖居中的 translate */
  transform: translate(-50%, -50%) scale(var(--pop, 1));
  width: var(--box);
  height: var(--box);
  box-sizing: border-box;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: calc(var(--box) * 0.22);
  background: transparent;
  color: var(--fx-ink, #16181d);
  transition-property: transform, background-color, border-color;
  transition-duration: 90ms;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-check__input:checked + .fx-check__box {
  /* 浅灰底、深色边框都从四个主题变量调出来，深浅主题都成立 */
  background: color-mix(in srgb, var(--fx-ink, #16181d) 10%, var(--fx-surface, #fff));
  border-color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, var(--fx-surface, #fff));
}
.fx-check__input:focus-visible + .fx-check__box {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-check__svg {
  display: block;
  width: 100%;
  height: 100%;
}
.fx-check__tick {
  stroke: currentColor;
  stroke-width: 2.6;
  stroke-dasharray: 100;
  transition-property: stroke-dashoffset;
  transition-duration: var(--tick-dur, 120ms);
  transition-timing-function: var(--tick-ease, ease-out);
}
.fx-check__text {
  line-height: 1.5;
}
.fx-check--disabled {
  cursor: not-allowed;
}
.fx-check__input:disabled + .fx-check__box,
.fx-check--disabled .fx-check__text {
  opacity: 0.45;
}
@media (prefers-reduced-motion: reduce) {
  .fx-check__box {
    transition-property: background-color, border-color;
  }
  .fx-check__tick {
    transition: none;
  }
}
</style>
`;export{e as default};