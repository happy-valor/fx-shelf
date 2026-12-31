var e=`<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 显示的文字，\\n 换行；每行各自水平扫光，不跨行斜切 */
    text?: string
    /** 一次扫光周期，单位毫秒 */
    duration?: number
    /** 扫光带宽度占文字宽度的比例 */
    sweepWidth?: number
    /** 扫光带中心亮度与强调色混合强度，范围 0 到 1 */
    intensity?: number
    /** 是否暂停循环 */
    paused?: boolean
  }>(),
  { text: '', duration: 2600, sweepWidth: 0.22, intensity: 0.55, paused: false },
)

// 带子再宽也不能盖满整行，留一段本色文字保证可读
const band = computed(() => Math.min(Math.max(props.sweepWidth, 0.06), 0.9))
const lift = computed(() => Math.min(Math.max(props.intensity, 0), 1))

// background-position 的百分比是按「盒子宽 - 带子宽」折算的，
// 所以要让带子边缘走到文字外 15%，得先除以 (1 - 带宽比例)
const span = computed(() => 1 / (1 - band.value))

const vars = computed(() => ({
  '--fx-gts-i': lift.value,
  '--fx-gts-w': \`\${band.value * 100}%\`,
  '--fx-gts-from': \`\${(-15 * span.value).toFixed(2)}%\`,
  '--fx-gts-to': \`\${(100 * span.value).toFixed(2)}%\`,
  '--fx-gts-dur': \`\${Math.max(1, props.duration)}ms\`,
  // 暂停只拨 play-state：换成 animation-name 会把进度清零
  '--fx-gts-run': props.paused ? 'paused' : 'running',
}))
<\/script>

<template>
  <span class="fx-gts" :style="vars">
    <span v-for="(line, i) in text.split('\\n')" :key="i" class="fx-gts__line">{{ line }}</span>
  </span>
</template>

<style scoped>
.fx-gts {
  display: inline-block;
  max-width: 100%;
  line-height: 1.25;
  color: var(--fx-ink, #16181d);
}
.fx-gts__line {
  /* 强调色向提亮后的文字色混合：深浅主题都只跟着这四个变量走 */
  --fx-gts-band: color-mix(
    in oklab,
    var(--fx-accent, #e5482d) calc(var(--fx-gts-i, 0.55) * 100%),
    oklch(from var(--fx-ink, #16181d) calc(l + 0.45) c h)
  );
  display: block;
  /* 两层都裁进文字里：下层是始终可读的本色文字，上层只有扫光带，所以不会外发光 */
  background-image:
    linear-gradient(90deg, transparent 0%, var(--fx-gts-band) 50%, transparent 100%),
    linear-gradient(var(--fx-ink, #16181d) 0%, var(--fx-ink, #16181d) 100%);
  background-size: var(--fx-gts-w) 100%, 100% 100%;
  background-repeat: no-repeat;
  background-position: var(--fx-gts-from) 0, 0 0;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: fx-gts-sweep var(--fx-gts-dur) cubic-bezier(0.33, 0, 0.2, 1) infinite;
  animation-play-state: var(--fx-gts-run);
}
@keyframes fx-gts-sweep {
  0% {
    background-position: var(--fx-gts-from) 0, 0 0;
  }
  10% {
    /* 带子前沿刚进文字，亮度到这里最大 */
    background-position: 0% 0, 0 0;
  }
  90% {
    background-position: 100% 0, 0 0;
  }
  100% {
    background-position: var(--fx-gts-to) 0, 0 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-gts__line {
    animation: none;
  }
}
</style>
`;export{e as default};