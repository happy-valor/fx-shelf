var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 光带数量，0 只显示底色，超过 6 自动限制为 6 */
    bandCount?: number
    /** 一轮起伏时长，单位毫秒，小于 4000 自动提升到 4000 */
    cycleDuration?: number
    /** 上下起伏幅度，占容器高度比例，超过 0.45 自动限制 */
    amplitude?: number
    /** 从强调色转色相的范围，0-0.5 */
    hueSpread?: number
    /** 光带柔化程度，0-1，越大边缘越散、越像雾 */
    softness?: number
    /** 暂停循环，恢复后从当前相位继续，不跳回起点 */
    paused?: boolean
  }>(),
  { bandCount: 3, cycleDuration: 18000, amplitude: 0.22, hueSpread: 0.18, softness: 0.55, paused: false },
)

const root = ref<HTMLElement>()
const offscreen = ref(false)
const tabHidden = ref(false)
let observer: IntersectionObserver | undefined

const count = computed(() => Math.max(0, Math.min(6, Math.round(props.bandCount))))
const duration = computed(() => Math.max(4000, props.cycleDuration))
const amp = computed(() => Math.min(0.45, Math.max(0, props.amplitude)))
const soft = computed(() => Math.min(1, Math.max(0, props.softness)))

// 高度在 18%-34% 间轮换；色相在 hueSpread×360° 的范围内均匀铺开
const bands = computed(() => {
  const n = count.value
  const spread = Math.min(0.5, Math.max(0, props.hueSpread)) * 360
  return Array.from({ length: n }, (_, i) => ({
    key: i,
    height: 18 + (i % 3) * 8,
    hue: n > 1 ? (i / (n - 1) - 0.5) * spread : 0,
    delay: (-i * duration.value) / n,
  }))
})

function onVisibility() {
  tabHidden.value = document.hidden
}

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    offscreen.value = !entry.isIntersecting
  })
  if (root.value) observer.observe(root.value)
  document.addEventListener('visibilitychange', onVisibility)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-aurora"
    :class="{ 'fx-aurora--halted': paused || offscreen || tabHidden }"
    :style="{
      '--fx-aurora-amp': amp,
      '--fx-aurora-blur': \`\${(soft * 50).toFixed(1)}px\`,
      '--fx-aurora-fade': \`\${(2 + soft * 45).toFixed(1)}%\`,
      '--fx-aurora-alpha': \`\${Math.round(30 + soft * 25)}%\`,
    }"
  >
    <span
      v-for="b in bands"
      :key="b.key"
      class="fx-aurora__wave"
      :style="{ animationDuration: \`\${duration}ms\`, animationDelay: \`\${b.delay}ms\` }"
    >
      <span class="fx-aurora__band" :style="{ height: \`\${b.height}%\`, filter: \`hue-rotate(\${b.hue.toFixed(1)}deg) blur(var(--fx-aurora-blur))\` }"></span>
    </span>
  </div>
</template>

<style scoped>
.fx-aurora {
  position: relative;
  width: 100%;
  height: 100%;
  /* 父容器塌缩时仍按 120px 渲染光带 */
  min-height: 120px;
  overflow: hidden;
  background: var(--fx-surface, #fff);
  --fx-aurora-c: color-mix(in srgb, var(--fx-accent, #e5482d) var(--fx-aurora-alpha, 44%), transparent);
}
.fx-aurora__wave {
  position: absolute;
  top: 0;
  left: -30%;
  width: 160%;
  height: 100%;
  /* 起伏用 transform 位移；wave 高度即容器高度，% 就是容器高度的比例 */
  animation-name: fx-aurora-float;
  animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
  animation-iteration-count: infinite;
}
.fx-aurora__band {
  position: absolute;
  top: 50%;
  left: 0;
  width: 100%;
  translate: 0 -50%;
  background: linear-gradient(
    90deg,
    transparent,
    var(--fx-aurora-c) var(--fx-aurora-fade, 26%),
    var(--fx-aurora-c) calc(100% - var(--fx-aurora-fade, 26%)),
    transparent
  );
}
@keyframes fx-aurora-float {
  0%,
  100% {
    transform: translate(-8%, calc(-1 * var(--fx-aurora-amp, 0.22) * 100%));
  }
  50% {
    transform: translate(8%, calc(var(--fx-aurora-amp, 0.22) * 100%));
  }
}
/* play-state 暂停保留当前相位，恢复后继续，不跳回起点 */
.fx-aurora--halted .fx-aurora__wave {
  animation-play-state: paused;
}
/* 减弱动态：直接去掉动画，光带静止在容器正中，内容不变 */
@media (prefers-reduced-motion: reduce) {
  .fx-aurora__wave {
    animation: none;
  }
}
</style>
`;export{e as default};