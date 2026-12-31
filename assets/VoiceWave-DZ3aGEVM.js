var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 可视波形柱数量，决定波形宽度和密度；0 或负数只显示中心线 */
    bars?: number
    /** 波形滚动速度倍率，0 会冻结 */
    speed?: number
    /** 振幅强度，0 到 1，控制柱条最大高度和起伏幅度 */
    intensity?: number
    /** 是否暂停；暂停时冻结当前波形，恢复时继续 */
    paused?: boolean
  }>(),
  { bars: 48, speed: 1, intensity: 0.75, paused: false },
)

// 柱宽 4px + 间距 4px；宽度变化只增减柱数，滚动相位不受影响
const STEP = 8
// 语音停顿处的柱高，px
const BASE = 2
// 一根柱从右端到左端约 bars × 90ms / speed，这里固定每步 90ms
const INTERVAL = 90

const root = ref<HTMLDivElement>()
const strip = ref<HTMLDivElement>()
const dims = ref({ w: 0, h: 120 })
const envs = ref<number[]>([])

let phase = 0
let frame = 0
let last = 0
let idx = 0
let reduced = false
const seeds = [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28]

// 三条低频正弦叠加成平滑包络：相邻柱差最大约 14%，不会出现锯齿状乱跳
function nextEnv() {
  idx += 1
  const v =
    0.5 +
    0.24 * Math.sin(idx * 0.31 + seeds[0]!) +
    0.16 * Math.sin(idx * 0.13 + seeds[1]!) +
    0.08 * Math.sin(idx * 0.61 + seeds[2]!)
  return Math.min(1, Math.max(0, v))
}

function barH(e: number) {
  const max = dims.value.h * Math.min(1, Math.max(0, props.intensity))
  return BASE + Math.max(0, e * (max - BASE))
}

function visibleCount() {
  if (props.bars <= 0) return 0
  return Math.min(Math.floor(props.bars), Math.max(0, Math.floor(dims.value.w / STEP)))
}

function running() {
  return !reduced && !props.paused && props.speed > 0 && visibleCount() > 0
}

function start() {
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function stop() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}

function tick(t: number) {
  // 标签页切回来 dt 会很大，钳一下避免整条波形跳掉
  const dt = Math.min(100, t - last)
  last = t
  phase += (dt * props.speed) / INTERVAL
  while (phase >= 1) {
    phase -= 1
    envs.value = [...envs.value.slice(1), nextEnv()]
  }
  if (strip.value) strip.value.style.transform = \`translateX(\${-phase * STEP}px)\`
  frame = requestAnimationFrame(tick)
}

// 重算尺寸和可见柱数：右侧柱保留，缺的从包络补，保持当前相位
function sync() {
  const el = root.value
  if (el) dims.value = { w: el.clientWidth, h: el.clientHeight }
  const n = visibleCount()
  const arr = envs.value.slice(Math.max(0, envs.value.length - n - 1))
  while (arr.length < n + 1) arr.push(nextEnv())
  envs.value = arr
  if (running()) start()
  else stop()
}

let observer: ResizeObserver | undefined
let mq: MediaQueryList | undefined

function onMotionChange() {
  reduced = mq?.matches ?? false
  sync()
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMotionChange)
  observer = new ResizeObserver(sync)
  if (root.value) observer.observe(root.value)
  sync()
})

onBeforeUnmount(() => {
  stop()
  observer?.disconnect()
  mq?.removeEventListener('change', onMotionChange)
})

watch(() => [props.paused, props.speed], () => sync())
watch(() => props.bars, () => sync())
<\/script>

<template>
  <div ref="root" class="fx-wave" role="img" aria-label="语音波形">
    <span class="fx-wave__line" aria-hidden="true" />
    <div ref="strip" class="fx-wave__strip" aria-hidden="true">
      <span v-for="(e, i) in envs" :key="i" class="fx-wave__bar" :style="{ height: \`\${barH(e)}px\` }" />
    </div>
  </div>
</template>

<style scoped>
.fx-wave {
  position: relative;
  width: 100%;
  height: 120px;
  overflow: hidden;
  /* 两端淡出用透明遮罩，不引入第二种颜色 */
  mask-image: linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
}
.fx-wave__line {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: var(--fx-line, #d9dce1);
}
.fx-wave__strip {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  will-change: transform;
}
.fx-wave__bar {
  width: 4px;
  border-radius: 2px;
  background: var(--fx-accent, #e5482d);
  /* 柱高向相邻柱的目标值过渡，不从底部升起也不弹跳 */
  transition: height 0.24s ease-out;
}
@media (prefers-reduced-motion: reduce) {
  .fx-wave__bar {
    transition: none;
  }
}
</style>
`;export{e as default};