var e=`<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 圆环直径，单位 px */
    size?: number
    /** 圆环线宽，单位 px */
    strokeWidth?: number
    /** 一次完整旋转与弧长伸缩周期，单位 ms */
    duration?: number
    /** 最短弧长占整圈的比例，0 到 1 */
    arcMin?: number
    /** 最长弧长占整圈的比例，0 到 1 */
    arcMax?: number
  }>(),
  { size: 48, strokeWidth: 4, duration: 1600, arcMin: 0.12, arcMax: 0.72 },
)

const clampRatio = (v: number) => Math.min(0.98, Math.max(0.02, v))
// 用 min/max 同时完成 clamp 和「arcMin 大于 arcMax 时交换」
const arcLo = computed(() => Math.min(clampRatio(props.arcMin), clampRatio(props.arcMax)))
const arcHi = computed(() => Math.max(clampRatio(props.arcMin), clampRatio(props.arcMax)))

// 线宽不小于一半时半径会负掉，压到 size/2 - 1；再保证小尺寸下至少 1px
const sw = computed(() => Math.max(1, Math.min(props.strokeWidth, props.size / 2 - 1)))
const r = computed(() => (props.size - sw.value) / 2)

// 最短弧比线宽还短，圆角端点会在两头叠出疙瘩，退回平头
const cap = computed(() => (2 * Math.PI * r.value * arcLo.value >= sw.value ? 'round' : 'butt'))
<\/script>

<template>
  <!-- pathLength=100 把周长归一化，动画里的数字直接就是「占整圈的比例」 -->
  <svg
    v-if="size > 0"
    class="fx-ring"
    role="status"
    aria-label="加载中"
    :width="size"
    :height="size"
    :viewBox="\`0 0 \${size} \${size}\`"
    :style="{
      '--dur': \`\${duration}ms\`,
      '--amin': arcLo * 100,
      '--amax': arcHi * 100,
    }"
  >
    <circle
      class="fx-ring__track"
      :cx="size / 2"
      :cy="size / 2"
      :r="r"
      :stroke-width="sw"
      fill="none"
    />
    <circle
      class="fx-ring__arc"
      :cx="size / 2"
      :cy="size / 2"
      :r="r"
      :stroke-width="sw"
      :stroke-linecap="cap"
      pathLength="100"
      fill="none"
    />
  </svg>
</template>

<style scoped>
.fx-ring {
  display: block;
}
.fx-ring__track {
  stroke: var(--fx-line, #d9dce1);
}
.fx-ring__arc {
  stroke: var(--fx-accent, #e5482d);
  /* dashoffset = 半条弧，把 dash 起点挪到弧中心两侧，伸缩时两端对称展开 */
  stroke-dasharray: var(--amin) 100;
  stroke-dashoffset: calc(var(--amin) / 2);
  transform-box: fill-box;
  transform-origin: center;
  animation:
    fx-ring-spin var(--dur) linear infinite,
    fx-ring-arc var(--dur) infinite;
}
@keyframes fx-ring-spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes fx-ring-arc {
  0% {
    stroke-dasharray: var(--amin) 100;
    stroke-dashoffset: calc(var(--amin) / 2);
    animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  }
  50% {
    stroke-dasharray: var(--amax) 100;
    stroke-dashoffset: calc(var(--amax) / 2);
    animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  }
  100% {
    stroke-dasharray: var(--amin) 100;
    stroke-dashoffset: calc(var(--amin) / 2);
  }
}
@media (prefers-reduced-motion: reduce) {
  /* 不动画，固定显示一段 arcMax 弧；role=status 的加载语义仍在 */
  .fx-ring__arc {
    animation: none;
    transform: none;
    stroke-dasharray: var(--amax) 100;
    stroke-dashoffset: calc(var(--amax) / 2);
  }
}
</style>
`;export{e as default};