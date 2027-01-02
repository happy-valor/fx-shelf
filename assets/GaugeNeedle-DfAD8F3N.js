var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 点击时依次循环切换的读数 */
    values?: number[]
    /** 仪表最小值 */
    min?: number
    /** 仪表最大值 */
    max?: number
    /** 指针从旧值到新值的动画时长，单位毫秒 */
    duration?: number
    /** 过冲比例，0 到 0.35，越大回摆越明显 */
    overshoot?: number
  }>(),
  { values: () => [24, 68, 91], min: 0, max: 100, duration: 700, overshoot: 0.12 },
)

const CX = 100
const CY = 90
const R = 84

// 过冲超过 0.35 时 cubic-bezier 的 y2 会大到指针甩过头收不回来，钳住
const ov = computed(() => Math.min(0.35, Math.max(0, props.overshoot)))

const clampOvValue = (v: number) => Math.min(props.max, Math.max(props.min, v))

function angleFor(v: number) {
  // min === max 时没有可映射的区间，指针停在起点，避免除零
  if (props.max <= props.min) return -120
  const t = (clampOvValue(v) - props.min) / (props.max - props.min)
  return -120 + 240 * t
}

const rad = (deg: number) => (deg * Math.PI) / 180
// 240° 的刻度弧，端点用三角算出来；large-arc=1 才走上面的长弧
const arc = (() => {
  const x1 = CX + R * Math.sin(rad(-120))
  const y1 = CY - R * Math.cos(rad(-120))
  const x2 = CX + R * Math.sin(rad(120))
  const y2 = CY - R * Math.cos(rad(120))
  return \`M \${x1.toFixed(2)} \${y1.toFixed(2)} A \${R} \${R} 0 1 1 \${x2.toFixed(2)} \${y2.toFixed(2)}\`
})()

const ticks = Array.from({ length: 17 }, (_, i) => {
  const a = rad(-120 + i * 15)
  const major = i % 2 === 0
  const inner = major ? R - 11 : R - 5
  return {
    x1: CX + R * Math.sin(a),
    y1: CY - R * Math.cos(a),
    x2: CX + inner * Math.sin(a),
    y2: CY - inner * Math.cos(a),
    major,
  }
})

const index = ref(0)
const shown = ref(clampOvValue(props.values?.[0] ?? props.min))
const angle = ref(angleFor(shown.value))
const numPhase = ref<'in' | 'out' | 'wait'>('in')
const timers: number[] = []

const needleStyle = computed(() => ({
  transform: \`rotate(\${angle.value}deg)\`,
  transitionDuration: \`\${props.duration}ms\`,
  // y2 > 1 让贝塞尔曲线冲过终点再回落：overshoot 就是超出的量
  transitionTimingFunction: \`cubic-bezier(0.2, \${(1 + ov.value).toFixed(2)}, 0.35, 1)\`,
}))

const clearTimers = () => {
  for (const t of timers) clearTimeout(t)
  timers.length = 0
}

// CSS transition 在旧过渡未结束时改目标值，会自然从当前实际角度接着过渡，不跳变
function next() {
  const vs = props.values ?? []
  if (vs.length < 2) return
  index.value = (index.value + 1) % vs.length
  const target = clampOvValue(vs[index.value]!)
  const nextAngle = angleFor(target)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || props.duration <= 0) {
    clearTimers()
    numPhase.value = 'in'
    shown.value = target
    angle.value = nextAngle
    return
  }
  angle.value = nextAngle
  if (nextAngle === angleFor(shown.value)) {
    clearTimers()
    numPhase.value = 'in'
    shown.value = target
    return
  }
  clearTimers()
  numPhase.value = 'out'
  timers.push(
    window.setTimeout(() => {
      shown.value = target
      numPhase.value = 'wait'
    }, 120),
  )
  // duration 很短时 0.55*duration 会撞进淡出的 120ms 里，把进场推后再交叠
  timers.push(window.setTimeout(() => (numPhase.value = 'in'), Math.max(props.duration * 0.55, 160)))
}

onBeforeUnmount(clearTimers)

defineExpose({ next })
<\/script>

<template>
  <div class="fx-gauge">
    <svg class="fx-gauge__dial" viewBox="0 0 200 144" aria-hidden="true">
      <path :d="arc" class="fx-gauge__arc" />
      <line
        v-for="(t, i) in ticks"
        :key="i"
        :x1="t.x1"
        :y1="t.y1"
        :x2="t.x2"
        :y2="t.y2"
        class="fx-gauge__tick"
        :class="{ 'is-major': t.major }"
      />
      <text :x="CX + (R + 4) * Math.sin(rad(-120))" :y="CY - (R + 4) * Math.cos(rad(-120))" class="fx-gauge__label">{{ min }}</text>
      <text :x="CX + (R + 4) * Math.sin(rad(120))" :y="CY - (R + 4) * Math.cos(rad(120))" class="fx-gauge__label">{{ max }}</text>
      <g class="fx-gauge__needle" :style="needleStyle">
        <line :x1="CX" :y1="CY + 12" :x2="CX" :y2="CY - 56" />
      </g>
      <circle :cx="CX" :cy="CY" r="5" class="fx-gauge__hub" />
    </svg>
    <span class="fx-gauge__num" :class="\`is-\${numPhase}\`">{{ shown }}</span>
  </div>
</template>

<style scoped>
.fx-gauge {
  position: relative;
  display: block;
  width: min(220px, 100%);
}
.fx-gauge__dial {
  display: block;
  width: 100%;
  height: auto;
}
.fx-gauge__arc {
  fill: none;
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent);
  stroke-width: 1.5;
}
.fx-gauge__tick {
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent);
  stroke-width: 1.5;
  stroke-linecap: round;
}
.fx-gauge__tick.is-major {
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent);
  stroke-width: 2;
}
.fx-gauge__label {
  fill: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 11px;
  text-anchor: middle;
}
.fx-gauge__needle {
  transform-box: view-box;
  transform-origin: 100px 90px;
  transition-property: transform;
  stroke: var(--fx-accent, #e5482d);
  stroke-width: 2.5;
  stroke-linecap: round;
}
.fx-gauge__hub {
  fill: var(--fx-accent, #e5482d);
}
.fx-gauge__num {
  position: absolute;
  left: 0;
  top: 75%; /* 指针尾巴在 71% 处结束，读数放它下面 */
  width: 100%;
  text-align: center;
  font-size: 30px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--fx-ink, #16181d);
  transition-property: opacity, transform;
  transition-duration: 120ms;
  transition-timing-function: ease-out;
}
.fx-gauge__num.is-out,
.fx-gauge__num.is-wait {
  opacity: 0;
  transform: translateY(-4px);
}
@media (prefers-reduced-motion: reduce) {
  .fx-gauge__needle,
  .fx-gauge__num {
    transition: none;
  }
}
</style>
`;export{e as default};