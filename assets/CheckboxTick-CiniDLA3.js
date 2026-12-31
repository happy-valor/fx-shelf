var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 勾选状态，受控时由外部传入 */
    modelValue?: boolean
    /** 勾选框边长，单位 px */
    size?: number
    /** 对勾画出或收回的基础时长，单位 ms */
    duration?: number
    /** 切换瞬间方框内缩比例，0.9 到 1 之间 */
    pressScale?: number
    /** 对勾描边粗细，单位 px */
    tickThickness?: number
  }>(),
  { modelValue: false, size: 40, duration: 320, pressScale: 0.94, tickThickness: 2 },
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const checked = ref(props.modelValue)
const box = ref<HTMLSpanElement>()
let pressTimer = 0

// 笔画用 pathLength=100 归一，dashoffset 直接当百分比用；
// 描边粗细换算回 viewBox 单位，保证渲染出来正好是 tickThickness px
const tickWidth = computed(() => (Math.max(1, props.tickThickness) * 40) / props.size)

function playPress() {
  const el = box.value
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  clearTimeout(pressTimer)
  const scale = Math.min(1, Math.max(0.9, props.pressScale))
  // 两段都从当前 transform 继续插值，连点时方框不跳变
  el.style.transitionDuration = \`\${props.duration * 0.35}ms\`
  el.style.transitionTimingFunction = 'ease-out'
  el.style.transform = \`scale(\${scale})\`
  pressTimer = window.setTimeout(() => {
    el.style.transitionDuration = \`\${props.duration * 0.55}ms\`
    el.style.transitionTimingFunction = 'cubic-bezier(0.34, 1.56, 0.64, 1)'
    el.style.transform = 'scale(1)'
  }, props.duration * 0.35)
}

function toggle() {
  checked.value = !checked.value
  emit('update:modelValue', checked.value)
  playPress()
}

// 外部改 modelValue 也走同一套动画；自己 emit 后父级回写会被这层挡掉
watch(
  () => props.modelValue,
  (v) => {
    if (v === checked.value) return
    checked.value = v
    playPress()
  },
)

onBeforeUnmount(() => clearTimeout(pressTimer))
<\/script>

<template>
  <button
    type="button"
    role="checkbox"
    :aria-checked="checked"
    class="fx-tick"
    :class="{ 'is-checked': checked }"
    :style="{
      '--fx-tick-dur': checked ? \`\${duration}ms\` : \`\${duration * 0.7}ms\`,
      '--fx-tick-ease': checked ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'ease-in',
    }"
    @click="toggle"
  >
    <span ref="box" class="fx-tick__box">
      <svg :width="size" :height="size" viewBox="0 0 40 40" aria-hidden="true">
        <rect class="fx-tick__rect" x="2" y="2" width="36" height="36" rx="8" />
        <path
          class="fx-tick__check"
          d="M 12 21 L 17.5 26.5 L 28.5 13.5"
          pathLength="100"
          :stroke-width="tickWidth"
          :style="{ strokeDashoffset: checked ? 0 : 100 }"
        />
      </svg>
    </span>
  </button>
</template>

<style scoped>
.fx-tick {
  display: inline-flex;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}
.fx-tick__box {
  display: inline-flex;
  transform: scale(1);
  transition-property: transform;
}
.fx-tick__rect {
  fill: none;
  stroke: var(--fx-line, #d9dce1);
  stroke-width: 2.5;
  transition-property: stroke;
  transition-duration: var(--fx-tick-dur, 320ms);
}
.fx-tick.is-checked .fx-tick__rect {
  stroke: var(--fx-accent, #e5482d);
}
.fx-tick__check {
  fill: none;
  stroke: var(--fx-accent, #e5482d);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 100;
  transition-property: stroke-dashoffset;
  transition-duration: var(--fx-tick-dur, 320ms);
  transition-timing-function: var(--fx-tick-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.fx-tick:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
  border-radius: 10px;
}
.fx-tick:disabled {
  cursor: not-allowed;
}
.fx-tick:disabled .fx-tick__rect {
  stroke: color-mix(in oklab, var(--fx-line, #d9dce1) 50%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .fx-tick__box,
  .fx-tick__rect,
  .fx-tick__check {
    transition: none;
  }
}
</style>
`;export{e as default};