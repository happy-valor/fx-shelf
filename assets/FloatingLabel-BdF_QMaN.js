var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 标签上移、缩放和边框缺口展开的时长，单位毫秒 */
    duration?: number
    /** 标签上移到边框上后的字号缩放比例 */
    labelScale?: number
    /** 标签从输入框内上移到边框上的距离，单位像素 */
    lift?: number
    /** 标签嵌入边框时左右留出的缺口宽度，单位像素 */
    gap?: number
  }>(),
  { duration: 220, labelScale: 0.75, lift: 24, gap: 12 },
)

// 属性（含 disabled）落到 input 上，禁用态交给 CSS :has()，组件不为此多开参数
defineOptions({ inheritAttrs: false })

const box = ref<HTMLLabelElement>()
const input = ref<HTMLInputElement>()
const text = ref<HTMLSpanElement>()
const hasText = ref(false)
const focused = ref(false)
// 挂载后一帧才开过渡：预填内容和自动填充进来时标签直接就位，不重播上移
const ready = ref(false)
/** 缺口宽 / 缺口中心位置，按缩小后的标签实测 */
const notchW = ref(0)
const notchX = ref(0)
let composing: boolean = false
let observer: ResizeObserver | undefined

function sync() {
  hasText.value = !!input.value?.value
}

// composition 期间不同步：拼音未上屏时内容看着是空的，标签会错误回位
function onInput() {
  if (!composing) sync()
}
function onCompositionStart() {
  composing = true
}
function onCompositionEnd() {
  composing = false
  sync()
}
function onBlur() {
  focused.value = false
  sync()
}

function measure() {
  const t = text.value, b = box.value
  if (!t || !b) return
  // offsetLeft 已经在框内左边距处，缩到 labelScale 后按中心定位缺口
  const w = t.offsetWidth * props.labelScale
  notchW.value = Math.round(Math.min(w + props.gap, b.clientWidth - 16))
  notchX.value = Math.round(t.offsetLeft + w / 2)
}

onMounted(() => {
  sync()
  measure()
  observer = new ResizeObserver(measure)
  if (box.value) observer.observe(box.value)
  requestAnimationFrame(() => (ready.value = true))
})

watch(() => [props.labelScale, props.gap], measure)

onBeforeUnmount(() => observer?.disconnect())
<\/script>

<template>
  <label
    ref="box"
    class="fx-fl"
    :class="{ 'is-ready': ready, 'is-focus': focused, 'is-filled': hasText }"
    :style="{
      '--fx-fl-dur': \`\${duration}ms\`,
      '--fx-fl-lift': \`\${lift}px\`,
      '--fx-fl-scale': labelScale,
      '--fx-fl-notch-w': \`\${notchW}px\`,
      '--fx-fl-notch-x': \`\${notchX}px\`,
    }"
  >
    <input
      ref="input"
      class="fx-fl__input"
      v-bind="$attrs"
      @focus="focused = true"
      @blur="onBlur"
      @input="onInput"
      @compositionstart="onCompositionStart"
      @compositionend="onCompositionEnd"
    />
    <!-- 标签自己不动 layout，只走 transform，缺口的宽度由 JS 实测 -->
    <span ref="text" class="fx-fl__text"><slot /></span>
    <span class="fx-fl__notch" aria-hidden="true"></span>
  </label>
</template>

<style scoped>
.fx-fl {
  --fx-fl-pad: 14px;
  position: relative;
  display: block;
  width: 100%;
  height: 48px;
  /* 字号从外面继承，标签和输入文字才能同字号同基线 */
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  transition-property: border-color, box-shadow;
  transition-duration: 0.16s;
}
.fx-fl__input {
  width: 100%;
  height: 100%;
  padding: 0 var(--fx-fl-pad);
  border: 0;
  border-radius: inherit;
  background: none;
  color: var(--fx-ink, #16181d);
  font: inherit;
  caret-color: var(--fx-accent, #e5482d);
  outline: none;
}
.fx-fl__text {
  position: absolute;
  top: 50%;
  left: var(--fx-fl-pad);
  z-index: 1; /* 压在缺口底色上面，不然上半截会被盖掉 */
  max-width: calc(100% - var(--fx-fl-pad) * 2);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--fx-ink, #16181d);
  pointer-events: none;
  transform-origin: left center;
  transform: translateY(-50%);
}
/* 缺口是条底色带，压在边框线上，从标签中心向两侧展开 */
.fx-fl__notch {
  position: absolute;
  top: -1px;
  left: var(--fx-fl-notch-x, 0);
  width: var(--fx-fl-notch-w, 0);
  height: 3px;
  background: var(--fx-surface, #fff);
  transform: translateX(-50%) scaleX(0);
}
.fx-fl.is-ready .fx-fl__text,
.fx-fl.is-ready .fx-fl__notch {
  transition-property: transform, color;
  transition-duration: var(--fx-fl-dur, 220ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
/* 聚焦但未输入：预备态，标签先抬 2px、边框加一圈强调色 */
.fx-fl.is-focus .fx-fl__text {
  transform: translateY(-50%) translateY(-2px);
}
.fx-fl:has(.fx-fl__input:focus) {
  border-color: var(--fx-accent, #e5482d);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fx-accent, #e5482d) 55%, transparent);
}
/* 有内容：完整上移，颜色转强调色，缺口展开 */
.fx-fl.is-filled .fx-fl__text {
  transform: translateY(-50%) translateY(calc(-1 * var(--fx-fl-lift, 24px))) scale(var(--fx-fl-scale, 0.75));
  color: var(--fx-accent, #e5482d);
}
.fx-fl.is-filled .fx-fl__notch {
  transform: translateX(-50%) scaleX(1);
}
.fx-fl__input::placeholder {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent);
}
/* 禁用：标签留在框内、边框完整，整框减淡 */
.fx-fl:has(.fx-fl__input:disabled) {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff));
}
.fx-fl:has(.fx-fl__input:disabled) .fx-fl__text {
  transform: translateY(-50%);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent);
}
.fx-fl:has(.fx-fl__input:disabled) .fx-fl__notch {
  transform: translateX(-50%) scaleX(0);
}
@media (prefers-reduced-motion: reduce) {
  .fx-fl,
  .fx-fl.is-ready .fx-fl__text,
  .fx-fl.is-ready .fx-fl__notch {
    transition: none;
  }
}
</style>
`;export{e as default};