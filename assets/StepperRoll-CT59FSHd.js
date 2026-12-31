var e=`<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前数值，支持 v-model */
    modelValue?: number
    /** 最小值，到达后减按钮禁用 */
    min?: number
    /** 最大值，到达后加按钮禁用 */
    max?: number
    /** 每次点击增减的步长，小数步长按其小数位显示 */
    step?: number
    /** 数字滚动时长，单位毫秒 */
    duration?: number
  }>(),
  { modelValue: 1, min: 0, max: 99, step: 1, duration: 280 },
)

const emit = defineEmits<{ (e: 'update:modelValue', value: number): void }>()

const places = computed(() => Math.min(4, (String(props.step).split('.')[1] ?? '').length))
const fmt = (v: number) => v.toFixed(places.value)
// 小数步长先放大成整数再缩回，免得滚出 0.30000000000000004 这种值
function snap(v: number) {
  const p = 10 ** places.value
  return Math.round(v * p) / p
}
const clamp = (v: number) => Math.min(props.max, Math.max(props.min, v))
// matchMedia 只在点击后调用，挂载前不碰 window
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// shown 是窗口中央停稳的值，target 是队列尽头要到的值，queued 记中间还排几格
const shown = ref(props.modelValue)
const target = ref(props.modelValue)
const pending = ref<{ value: number; dir: number } | null>(null)
const queued = ref(0)
const playTick = ref(0)
const ghost = ref<HTMLSpanElement>()
const ghostText = ref('')
const widthPx = ref(0)

const canUp = computed(() => target.value < props.max)
const canDown = computed(() => target.value > props.min)
// 新数字从哪侧进：加 = 从下方（+100%），减 = 从上方（-100%）
const shiftStyle = computed(() => ({ '--fx-shift': \`\${pending.value?.dir === 1 ? 100 : -100}%\` }))

// 窗口宽度靠隐藏幽灵量出来，字重和 tabular-nums 要和窗口一致，量出来才准
function remeasure(text: string) {
  ghostText.value = text
  nextTick().then(() => {
    if (ghost.value) widthPx.value = ghost.value.offsetWidth
  })
}

function play() {
  const diff = target.value - shown.value
  if (!diff) {
    queued.value = 0
    return
  }
  const dir = Math.sign(diff)
  if (reduced()) {
    shown.value = target.value
    queued.value = 0
    remeasure(fmt(shown.value))
    return
  }
  // 队列里不止一格就一格一格滚，只剩最后一格（含合并后的）直接滚到目标值
  const dest = queued.value > 1 ? snap(shown.value + dir * props.step) : target.value
  if (dest === shown.value) {
    queued.value = 0
    return
  }
  queued.value = Math.max(0, queued.value - 1)
  playTick.value++
  pending.value = { value: dest, dir }
  remeasure(fmt(dest))
}

function bump(dir: 1 | -1) {
  const next = clamp(snap(target.value + dir * props.step))
  if (next === target.value) return
  target.value = next
  emit('update:modelValue', next)
  queued.value++
  // 连点排队超过 3 次合并成一跳，数字不会滚半天才停
  if (queued.value > 3) queued.value = 1
  if (!pending.value) play()
}

function onEnd() {
  if (!pending.value) return
  shown.value = pending.value.value
  pending.value = null
  if (queued.value > 0) play()
}

watch(
  () => props.modelValue,
  (v) => {
    if (v === target.value) return
    // 外部改值丢掉未播的队列，只保留向新值的一次滚动
    target.value = clamp(v)
    queued.value = 1
    if (!pending.value) play()
  },
)

onMounted(() => remeasure(fmt(shown.value)))
<\/script>

<template>
  <div class="fx-stepper" :style="{ '--fx-stepper-dur': duration + 'ms' }">
    <button type="button" class="fx-stepper__btn fx-stepper__btn--up" :disabled="!canUp" aria-label="增加" @click="bump(1)">
      <!-- key 每滚一次换新，连播时符号的偏移动画才会重新起跳 -->
      <span :key="\`up-\${playTick}\`" class="fx-stepper__icon" :class="{ 'is-nudge': pending?.dir === 1 }">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg>
      </span>
    </button>

    <!-- 点数字窗等同于点加，整个组件中心也是热区 -->
    <div class="fx-stepper__win" :style="{ width: widthPx + 'px' }" aria-hidden="true" @click.self="bump(1)">
      <span :key="\`cur-\${playTick}\`" class="fx-stepper__num" :class="{ 'is-out': !!pending }" :style="shiftStyle">{{ fmt(shown) }}</span>
      <span v-if="pending" :key="\`new-\${playTick}\`" class="fx-stepper__num is-in" :style="shiftStyle" @animationend="onEnd">{{ fmt(pending.value) }}</span>
    </div>

    <button type="button" class="fx-stepper__btn fx-stepper__btn--down" :disabled="!canDown" aria-label="减少" @click="bump(-1)">
      <span :key="\`down-\${playTick}\`" class="fx-stepper__icon" :class="{ 'is-nudge': pending?.dir === -1 }">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg>
      </span>
    </button>

    <span ref="ghost" class="fx-stepper__ghost" aria-hidden="true">{{ ghostText }}</span>
    <span class="fx-stepper__sr" role="status">{{ fmt(target) }}</span>
  </div>
</template>

<style scoped>
.fx-stepper { position: relative; display: inline-flex; flex-direction: column; align-items: center; gap: 10px; font-size: 52px; color: var(--fx-ink, #16181d); }
.fx-stepper__btn { width: 92px; height: 46px; display: flex; align-items: center; justify-content: center; padding: 0; border: 1.5px solid var(--fx-line, #d9dce1); border-radius: 12px; background: var(--fx-surface, #fff); color: var(--fx-ink, #16181d); cursor: pointer; transition: border-color 0.18s ease; }
.fx-stepper__btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--fx-ink, #16181d) 40%, var(--fx-line, #d9dce1)); }
.fx-stepper__btn:active:not(:disabled) { border-color: var(--fx-accent, #e5482d); }
.fx-stepper__btn:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-stepper__btn:disabled { opacity: 0.45; cursor: not-allowed; }
.fx-stepper__icon { display: flex; }
.fx-stepper__btn--up .fx-stepper__icon { --fx-nudge: -2px; }
.fx-stepper__btn--down .fx-stepper__icon { --fx-nudge: 2px; }
.fx-stepper__icon.is-nudge { animation: fx-stepper-nudge var(--fx-stepper-dur, 280ms) cubic-bezier(0.34, 1.56, 0.64, 1); }
.fx-stepper__win { position: relative; height: 1.3em; line-height: 1.3; font-weight: 700; font-variant-numeric: tabular-nums; overflow: hidden; transition: width var(--fx-stepper-dur, 280ms) cubic-bezier(0.22, 1, 0.36, 1); }
.fx-stepper__num { position: absolute; inset: 0; text-align: center; pointer-events: none; }
.fx-stepper__num.is-out { animation: fx-stepper-out var(--fx-stepper-dur, 280ms) cubic-bezier(0.22, 1, 0.36, 1) both; }
.fx-stepper__num.is-in { animation: fx-stepper-in var(--fx-stepper-dur, 280ms) cubic-bezier(0.22, 1, 0.36, 1) both; }
.fx-stepper__ghost { position: absolute; left: 0; top: -9999px; visibility: hidden; white-space: nowrap; font-weight: 700; font-variant-numeric: tabular-nums; }
.fx-stepper__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  .fx-stepper__win { transition: none; }
  .fx-stepper__num, .fx-stepper__icon { animation: none; }
}
/* 方向写在 --fx-shift 里，一套关键帧覆盖上下两个方向 */
@keyframes fx-stepper-out { from { transform: translateY(0); opacity: 1; } to { transform: translateY(calc(-1 * var(--fx-shift, 100%))); opacity: 0; } }
@keyframes fx-stepper-in { from { transform: translateY(var(--fx-shift, 100%)); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes fx-stepper-nudge { 45% { transform: translateY(var(--fx-nudge, -2px)); } }
</style>
`;export{e as default};