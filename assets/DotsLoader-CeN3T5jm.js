var e=`<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 圆点直径，单位 px */
    dotSize?: number
    /** 圆点之间的间距，单位 px */
    gap?: number
    /** 圆点每次向上移动的距离，单位 px */
    lift?: number
    /** 一轮循环时长，单位 ms */
    duration?: number
  }>(),
  { dotSize: 8, gap: 8, lift: 6, duration: 1200 },
)

// 低于 300ms 起伏会变成闪烁；抬得比两个直径还高就脱离基线太远，都收回来
const safeDuration = computed(() => Math.max(props.duration, 300))
const safeLift = computed(() => Math.min(props.lift, props.dotSize * 2))
<\/script>

<template>
  <span class="fx-dots" role="status" aria-label="正在等待" :style="{ gap: \`\${gap}px\` }">
    <span
      v-for="i in 3"
      :key="i"
      class="fx-dots__dot"
      aria-hidden="true"
      :style="{
        width: \`\${dotSize}px\`,
        height: \`\${dotSize}px\`,
        '--fx-dots-lift': \`\${-safeLift}px\`,
        animationDuration: \`\${safeDuration}ms\`,
        animationDelay: \`\${((i - 1) * safeDuration) / 3}ms\`,
      }"
    />
  </span>
</template>

<style scoped>
.fx-dots {
  display: inline-flex;
  align-items: center;
}
.fx-dots__dot {
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--fx-accent, #e5482d);
  animation-name: fx-dots-rise;
  animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
  animation-iteration-count: infinite;
}
@keyframes fx-dots-rise {
  0% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(var(--fx-dots-lift, -6px));
  }
  100% {
    transform: translateY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-dots__dot {
    animation: none;
    transform: none;
  }
  .fx-dots__dot:nth-child(1) {
    opacity: 0.35;
  }
  .fx-dots__dot:nth-child(2) {
    opacity: 0.65;
  }
  .fx-dots__dot:nth-child(3) {
    opacity: 1;
  }
}
</style>
`;export{e as default};