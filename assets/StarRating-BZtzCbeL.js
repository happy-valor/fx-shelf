var e=`<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前评分，范围 0 到 maxStars；点击后通过 update:modelValue 通知父级 */
    modelValue?: number
    /** 星星数量 */
    maxStars?: number
    /** 相邻星点亮或熄灭之间的延迟毫秒数 */
    stagger?: number
    /** 单颗星点亮或熄灭动画的持续毫秒数 */
    duration?: number
    /** 禁用：不响应点击，星形描边降低对比 */
    disabled?: boolean
  }>(),
  { modelValue: 0, maxStars: 5, stagger: 70, duration: 260, disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [number] }>()

// 五角星路径（24x24 视口），不依赖字体图标
const STAR = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21Z'

const clamped = computed(() => clamp(props.modelValue))

function clamp(v: number) {
  const n = Math.round(Number(v))
  if (!Number.isFinite(n)) return 0
  return Math.min(Math.max(n, 0), Math.max(props.maxStars, 1))
}

// seq 作为动画层的 key：每次点击整层重建，CSS 动画从头重放，旧序列随之作废（连续快速点击不叠加）
const seq = ref(0)
const anims = ref<{ name: 'light' | 'dim'; delay: number }[]>([])

function pick(index: number) {
  if (props.disabled) return
  const from = clamped.value
  // 点击当前最高选中星 = 取消全部评分
  const to = index + 1 === from ? 0 : index + 1
  // 减弱动态：不排延迟，stagger 归零，只切换颜色
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const plan: { name: 'light' | 'dim'; delay: number }[] = []
  if (to > from) {
    for (let i = from; i < to; i++) plan[i] = { name: 'light', delay: calm ? 0 : (i - from) * props.stagger }
  } else {
    for (let i = from - 1; i >= to; i--) plan[i] = { name: 'dim', delay: calm ? 0 : (from - 1 - i) * props.stagger }
  }
  anims.value = plan
  seq.value++
  emit('update:modelValue', to)
}
<\/script>

<template>
  <div
    class="fx-starsr"
    role="group"
    :aria-label="\`评分 \${clamped} 分，共 \${maxStars} 分\`"
  >
    <button
      v-for="i in maxStars"
      :key="i"
      type="button"
      class="fx-starsr__star"
      :class="{
        'is-on': i <= clamped,
        'is-light': anims[i - 1]?.name === 'light',
        'is-dim': anims[i - 1]?.name === 'dim',
      }"
      :disabled="disabled"
      :aria-label="\`评 \${i} 分\`"
      @click="pick(i - 1)"
    >
      <span
        class="fx-starsr__body"
        :key="seq"
        :style="{ '--dur': \`\${duration}ms\`, '--d': \`\${anims[i - 1]?.delay ?? 0}ms\` }"
      >
        <svg class="fx-starsr__base" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" /></svg>
        <svg class="fx-starsr__fill" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" /></svg>
        <span class="fx-starsr__ring" aria-hidden="true"></span>
      </span>
    </button>
  </div>
</template>

<style scoped>
.fx-starsr {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  max-width: 100%;
  color: var(--fx-ink, #16181d);
}
.fx-starsr__star {
  flex: 1 1 0;
  min-width: 28px; /* 窄容器里热区下限，避免误点 */
  max-width: 44px;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}
.fx-starsr__star:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
  border-radius: 6px;
}
.fx-starsr__star:disabled {
  cursor: not-allowed;
}
.fx-starsr__body {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}
.fx-starsr__base,
.fx-starsr__fill {
  position: absolute;
  inset: 6%;
  width: 88%;
  height: 88%;
}
.fx-starsr__base path {
  fill: var(--fx-surface, #fff);
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 38%, var(--fx-surface, #fff));
  stroke-width: 1.6;
  stroke-linejoin: round;
}
.fx-starsr__star:disabled .fx-starsr__base path {
  /* 禁用时线条色向底色掺，对比降低 */
  stroke: color-mix(in srgb, var(--fx-line, #d9dce1) 55%, var(--fx-surface, #fff));
}
.fx-starsr__fill {
  transform: scale(0.15);
  opacity: 0;
  transform-origin: 50% 50%;
}
.fx-starsr__fill path {
  fill: var(--fx-accent, #e5482d);
}
.fx-starsr__star.is-on .fx-starsr__fill {
  transform: scale(1);
  opacity: 1;
}
.fx-starsr__star.is-on:disabled .fx-starsr__fill {
  opacity: 0.55;
}
.fx-starsr__ring {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 160%; /* 直径 = 星宽 1.6 倍，scale 0 → 1 即扩散到位 */
  aspect-ratio: 1;
  transform: translate(-50%, -50%) scale(0);
  border-radius: 50%;
  border: 1.5px solid var(--fx-line, #d9dce1);
  opacity: 0;
  pointer-events: none;
}

/* 点亮：实心星从中心扩张；整星前 60% 放大、后 40% 回正 */
.fx-starsr__star.is-light .fx-starsr__fill {
  animation: fx-starsr-light var(--dur, 260ms) cubic-bezier(0.2, 0.8, 0.2, 1) var(--d, 0ms) both;
}
.fx-starsr__star.is-light .fx-starsr__body {
  animation: fx-starsr-pop var(--dur, 260ms) ease-out var(--d, 0ms) both;
}
@keyframes fx-starsr-light {
  0% { transform: scale(0.15); opacity: 0; }
  12% { transform: scale(0.24); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
@keyframes fx-starsr-pop {
  0% { transform: scale(1); }
  60% { transform: scale(1.1); }
  100% { transform: scale(1); }
}

/* 熄灭：实心星向中心收缩；整星轻微缩小 */
.fx-starsr__star.is-dim .fx-starsr__fill {
  animation: fx-starsr-dim var(--dur, 260ms) cubic-bezier(0.2, 0.8, 0.2, 1) var(--d, 0ms) both;
}
.fx-starsr__star.is-dim .fx-starsr__body {
  animation: fx-starsr-shrink var(--dur, 260ms) ease-out var(--d, 0ms) both;
}
@keyframes fx-starsr-dim {
  0% { transform: scale(1); opacity: 1; }
  88% { transform: scale(0.18); opacity: 1; }
  100% { transform: scale(0.15); opacity: 0; }
}
@keyframes fx-starsr-shrink {
  0% { transform: scale(1); }
  60% { transform: scale(0.92); }
  100% { transform: scale(1); }
}

/* 点亮瞬间的细圆环，400ms ease-out 淡出 */
.fx-starsr__star.is-light .fx-starsr__ring {
  animation: fx-starsr-ring 400ms ease-out var(--d, 0ms) both;
}
@keyframes fx-starsr-ring {
  0% { transform: translate(-50%, -50%) scale(0); opacity: 0.35; }
  100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .fx-starsr__fill,
  .fx-starsr__body,
  .fx-starsr__ring {
    animation: none !important;
  }
  .fx-starsr__ring {
    opacity: 0;
  }
}
</style>
`;export{e as default};