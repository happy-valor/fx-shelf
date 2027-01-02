var e=`<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 开关当前状态，受控使用 */
    modelValue?: boolean
    /** 滑块从一侧移动到另一侧的总时长，单位毫秒 */
    duration?: number
    /** 滑块最大宽度相对静止宽度的倍数，1 表示不拉伸 */
    stretchAmount?: number
    /** 最大拉伸出现在行程中的比例，0 到 1 */
    stretchPeak?: number
    /** 禁用开关：不响应点击，状态变化也不播放动画 */
    disabled?: boolean
  }>(),
  { modelValue: false, duration: 360, stretchAmount: 1.8, stretchPeak: 0.35, disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const PAD = 10
const REST_W = 56
const TRACK_W = 160
const INNER_W = TRACK_W - PAD * 2
const TRAVEL = INNER_W - REST_W
const SAFETY = 4

// 位移走 cubic-bezier(0.22,1,0.36,1)（y1=y2=1，故 y=3t-3t²+t³ 单调）。
// 规格要求最大拉伸出现在“行程”的 stretchPeak 处而非时间的 stretchPeak 处，
// 这条位移曲线前段很陡，两个时刻差很多，所以先反解到位移 peak 的时间，再换算成拉伸段时长。
function growMs() {
  const peak = Math.min(1, Math.max(0, props.stretchPeak))
  let lo = 0
  let hi = 1
  for (let i = 0; i < 20; i++) {
    const t = (lo + hi) / 2
    if (3 * t - 3 * t * t + t * t * t < peak) lo = t
    else hi = t
  }
  const t = (lo + hi) / 2
  const mt = 1 - t
  return Math.round(props.duration * (3 * mt * mt * t * 0.22 + 3 * mt * t * t * 0.36 + t * t * t))
}

function maxW() {
  const atPeak = PAD + Math.min(1, Math.max(0, props.stretchPeak)) * TRAVEL
  // 上限还要保证拉伸最宽时滑块前缘不顶出轨道右缘
  return Math.max(
    REST_W,
    Math.min(REST_W * props.stretchAmount, INNER_W - SAFETY * 2, INNER_W - (atPeak - PAD)),
  )
}

const x = ref(props.modelValue ? TRAVEL : 0)
const w = ref(REST_W)
const fw = ref(props.modelValue ? TRACK_W : 0)
const wDur = ref(props.duration)
const dur = ref(\`\${props.duration}ms\`)

let timer: ReturnType<typeof setTimeout> | undefined

watch(
  () => props.modelValue,
  (on) => {
    clearTimeout(timer)
    x.value = on ? TRAVEL : 0
    fw.value = on ? TRACK_W : 0
    // 禁用或减弱动态时状态直接到位，不播动画
    if (props.disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      w.value = REST_W
      dur.value = '0ms'
      wDur.value = 0
      return
    }
    dur.value = \`\${props.duration}ms\`
    // 直接改写当前过渡的目标值：CSS 过渡会从此刻的位移和宽度继续，
    // 连续点击时不跳回起点，拉伸段计时也从头重开
    const grow = growMs()
    w.value = maxW()
    wDur.value = grow
    timer = setTimeout(() => {
      wDur.value = Math.max(0, props.duration - grow)
      w.value = REST_W
    }, grow)
  },
)

function toggle() {
  emit('update:modelValue', !props.modelValue)
}

onBeforeUnmount(() => clearTimeout(timer))
<\/script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :disabled="disabled"
    class="fx-switch"
    :style="{
      '--fx-ss-x': \`\${x}px\`,
      '--fx-ss-w': \`\${w}px\`,
      '--fx-ss-fw': \`\${fw}px\`,
      '--fx-ss-dur': dur,
      '--fx-ss-wdur': \`\${wDur}ms\`,
    }"
    @click="toggle"
  >
    <span class="fx-switch__fill"></span>
    <span class="fx-switch__thumb"></span>
  </button>
</template>

<style scoped>
/* 注册后位移和宽度才能各自过渡，同时让宽度随时按位移封顶，滑块不会伸出轨道 */
@property --fx-ss-x { syntax: '<length>'; inherits: true; initial-value: 0px; }
@property --fx-ss-w { syntax: '<length>'; inherits: true; initial-value: 56px; }
.fx-switch {
  position: relative;
  flex: none;
  width: 160px;
  height: 76px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--fx-line, #d9dce1);
  cursor: pointer;
}
.fx-switch__fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--fx-ss-fw, 0px);
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
  transition: width var(--fx-ss-dur, 360ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-switch__thumb {
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: 10px;
  width: min(var(--fx-ss-w, 56px), 140px - var(--fx-ss-x, 0px));
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
  transform: translateX(var(--fx-ss-x, 0px));
  transition-property: --fx-ss-x, --fx-ss-w;
  transition-duration: var(--fx-ss-dur, 360ms), var(--fx-ss-wdur, 360ms);
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1), ease-out;
}
.fx-switch:hover .fx-switch__thumb {
  box-shadow: 0 1px 6px rgb(0 0 0 / 0.32);
}
.fx-switch:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-switch:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .fx-switch__fill,
  .fx-switch__thumb {
    transition: none;
  }
}
</style>
`;export{e as default};