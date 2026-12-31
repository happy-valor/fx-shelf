var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前目标数值，范围 0 到 100；超出范围时自动夹取 */
    value?: number
    /** 每次点击圆环时数值变化的步长 */
    step?: number
    /** 数值变化动画时长，单位毫秒；设为 0 时直接跳到目标值 */
    duration?: number
    /** 圆环线宽，决定进度弧和底环的粗细 */
    thickness?: number
    /** 圆环直径，单位 px */
    size?: number
  }>(),
  { value: 68, step: 25, duration: 650, thickness: 12, size: 160 },
)

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0)

// 真正画在屏幕上的数值：弧长和中心数字每帧都读它，二者共用一个进度才不会错位
const shown = ref(0)
const target = ref(clamp(props.value))
let frame = 0

function animateTo(to: number) {
  cancelAnimationFrame(frame)
  const from = shown.value
  // 中途再次点击时从当前实时弧长续走，而不是跳回上一次的目标
  if (to === from || props.duration <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    shown.value = to
    return
  }
  const t0 = performance.now()
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / props.duration)
    // easeInOutCubic
    const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
    shown.value = from + (to - from) * e
    if (p < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}

function onClick() {
  const next = target.value + props.step > 100 ? 0 : target.value + props.step
  target.value = next
  animateTo(next)
}

watch(
  () => props.value,
  (v) => {
    target.value = clamp(v)
    animateTo(target.value)
  },
)

onMounted(() => animateTo(target.value))
onBeforeUnmount(() => cancelAnimationFrame(frame))

// 线宽超过直径一半时半径会负掉，压到 size/2 - 1；小尺寸下至少留 1px
const sw = computed(() => Math.max(1, Math.min(props.thickness, props.size / 2 - 1)))
const r = computed(() => (props.size - sw.value) / 2)
// 快到整圈时换成平头端点，否则两个圆角端头会在 12 点处叠出疙瘩
const full = computed(() => shown.value > 99.5)
<\/script>

<template>
  <button
    type="button"
    class="fx-cp"
    :aria-label="\`进度 \${Math.round(target)}%\`"
    :style="{ width: \`\${size}px\`, height: \`\${size}px\`, '--fs': \`\${Math.round(size * 0.26)}px\` }"
    @click="onClick"
  >
    <!-- pathLength=100 把周长归一化，dasharray 里的数字直接就是百分比 -->
    <svg
      class="fx-cp__svg"
      aria-hidden="true"
      :width="size"
      :height="size"
      :viewBox="\`0 0 \${size} \${size}\`"
    >
      <circle class="fx-cp__track" :cx="size / 2" :cy="size / 2" :r="r" :stroke-width="sw" fill="none" />
      <circle
        class="fx-cp__arc"
        :cx="size / 2"
        :cy="size / 2"
        :r="r"
        :stroke-width="sw"
        pathLength="100"
        fill="none"
        :stroke-linecap="full ? 'butt' : 'round'"
        :stroke-dasharray="full ? 'none' : \`\${shown} 100\`"
        :opacity="shown < 0.5 ? 0 : 1"
      />
    </svg>
    <span class="fx-cp__text">{{ Math.round(shown) }}%</span>
  </button>
</template>

<style scoped>
.fx-cp {
  position: relative;
  display: block;
  max-width: 100%;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  cursor: pointer;
  transition: background-color 0.2s ease;
}
.fx-cp:hover {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 6%, var(--fx-surface, #fff));
}
.fx-cp:active {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, var(--fx-surface, #fff));
}
.fx-cp:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-cp__svg {
  display: block;
}
.fx-cp__track {
  stroke: var(--fx-line, #d9dce1);
}
.fx-cp__arc {
  stroke: var(--fx-accent, #e5482d);
  /* 虚线默认从 3 点起画，转 -90 度把起点挪到 12 点，弧沿顺时针增长 */
  transform: rotate(-90deg);
  transform-box: fill-box;
  transform-origin: center;
}
.fx-cp__text {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--fx-ink, #16181d);
  font-size: var(--fs, 40px);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
@media (prefers-reduced-motion: reduce) {
  .fx-cp {
    transition: none;
  }
}
</style>
`;export{e as default};