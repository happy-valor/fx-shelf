var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, type CSSProperties } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 色团数量，2–6；越多融合越复杂，开销也越大 */
    blobCount?: number
    /** 漂移速度倍率，0 暂停，0.25–3 */
    speed?: number
    /** 色团模糊半径，单位 vmin；越大越柔和 */
    softness?: number
    /** 强调色派生色团的色相偏移范围，单位度 */
    hueSpread?: number
    /** 色团透明度，0.2–0.8 */
    contrast?: number
  }>(),
  { blobCount: 4, speed: 1, softness: 45, hueSpread: 24, contrast: 0.55 },
)

// 锚点按规格给定的顺序取，前两个是中性色团，其余从强调色转色相
const anchors: [number, number][] = [[18, 22], [78, 28], [30, 72], [72, 78], [50, 50], [12, 58]]

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}

const root = ref<HTMLDivElement>()
const visible = ref(true)
let observer: IntersectionObserver | undefined

// speed=0 时沿用最后一次的有效速度，恢复后接着当前周期走，不跳回起点
let lastRate = 1
const rate = computed(() => {
  if (props.speed <= 0) return lastRate
  lastRate = clamp(props.speed, 0.25, 3)
  return lastRate
})

const blobs = computed(() => {
  const n = clamp(Math.round(props.blobCount), 2, 6)
  const spread = clamp(props.hueSpread, 0, 120)
  return anchors.slice(0, n).map(([x, y], i) => ({
    i,
    x,
    y,
    neutral: i < 2,
    // 奇偶交替 ±hueSpread，让派生色团分居强调色两侧
    hue: i < 2 ? 0 : i % 2 === 1 ? spread : -spread,
  }))
})

const rootStyle = computed(() => ({
  '--fx-mg-op': String(clamp(props.contrast, 0.2, 0.8)),
  '--fx-mg-soft': \`\${clamp(props.softness, 0, 90)}vmin\`,
  '--fx-mg-dur': \`\${(24 / rate.value).toFixed(2)}s\`,
  // speed=0 或组件滚出视口时暂停，CSS 停在当前帧
  '--fx-mg-run': props.speed <= 0 || !visible.value ? 'paused' : 'running',
})) as unknown as CSSProperties

onMounted(() => {
  observer = new IntersectionObserver((entries) => (visible.value = entries[0]?.isIntersecting ?? true))
  if (root.value) observer.observe(root.value)
})

onBeforeUnmount(() => observer?.disconnect())
<\/script>

<template>
  <!-- 纯装饰背景，整层对读屏隐藏；inset:0 由外层容器定位 -->
  <div ref="root" class="fx-mg" aria-hidden="true" :style="rootStyle">
    <span
      v-for="b in blobs"
      :key="b.i"
      class="fx-mg__blob"
      :class="b.neutral ? 'fx-mg__blob--neutral' : 'fx-mg__blob--accent'"
      :style="\`--fx-mg-x:\${b.x}%;--fx-mg-y:\${b.y}%;--fx-mg-hue:\${b.hue}deg;--fx-mg-delay:\${(-3 * b.i / rate).toFixed(2)}s\`"
    />
  </div>
</template>

<style scoped>
.fx-mg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  --fx-mg-size: max(35vmin, min(60vmin, 300px));
}
.fx-mg__blob {
  position: absolute;
  width: var(--fx-mg-size);
  height: var(--fx-mg-size);
  left: calc(var(--fx-mg-x) - var(--fx-mg-size) / 2);
  top: calc(var(--fx-mg-y) - var(--fx-mg-size) / 2);
  border-radius: 50%;
  opacity: var(--fx-mg-op);
  filter: blur(var(--fx-mg-soft));
  animation: fx-mg-drift var(--fx-mg-dur) cubic-bezier(0.45, 0.05, 0.55, 0.95) var(--fx-mg-delay) infinite;
  animation-play-state: var(--fx-mg-run);
  will-change: transform;
}
/* 中性色团混 --line 与 --ink：单靠 --line 在深色主题下与底色几乎同深浅，
   掺一点 --ink（深色主题里是浅色）保证两个主题都看得见 */
.fx-mg__blob--neutral {
  background: radial-gradient(
    circle,
    color-mix(in srgb, color-mix(in srgb, var(--fx-line, #d9dce1) 70%, var(--fx-ink, #16181d)) 80%, transparent) 0%,
    transparent 65%
  );
}
.fx-mg__blob--accent {
  background: radial-gradient(circle, color-mix(in srgb, var(--fx-accent, #e5482d) 75%, transparent) 0%, transparent 65%);
  filter: blur(var(--fx-mg-soft)) hue-rotate(var(--fx-mg-hue));
}
@keyframes fx-mg-drift {
  0%,
  100% {
    transform: translate(0, 0) scale(1);
  }
  33% {
    transform: translate(10vw, -6vh) scale(1.12);
  }
  66% {
    transform: translate(-8vw, 9vh) scale(0.94);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-mg__blob {
    animation: none;
    /* 停在初始锚点，降低存在感 */
    opacity: calc(var(--fx-mg-op) * 0.6);
  }
}
</style>
`;export{e as default};