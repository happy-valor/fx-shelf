var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 椭圆长轴半径，决定轨道左右宽度 */
    radiusX?: number
    /** 椭圆短轴半径，决定轨道上下深度 */
    radiusY?: number
    /** 小点平均绕一圈的时间，单位毫秒 */
    period?: number
    /** 近端最大角速度相对远端角速度的倍数 */
    speedRatio?: number
    /** 轨道上的小点数量，1 到 5 */
    dotCount?: number
  }>(),
  { radiusX: 28, radiusY: 12, period: 1800, speedRatio: 2.6, dotCount: 1 },
)

const DOT = 8

// 半径太小看不清；水平轴短于垂直轴时交换，保证近端（下半轨）在屏幕下方
const rx = computed(() => Math.max(4, Math.max(props.radiusX, props.radiusY)))
const ry = computed(() => Math.max(4, Math.min(props.radiusX, props.radiusY)))
const spin = computed(() => Math.max(600, props.period))
const ratio = computed(() => Math.max(1, props.speedRatio))
const count = computed(() => Math.min(5, Math.max(1, Math.round(props.dotCount))))

const fitW = computed(() => rx.value * 2 + DOT)
const fitH = computed(() => ry.value * 2 + DOT)

// 角速度乘数 m(θ) 沿一圈的积分决定基准角速度，这样整圈平均时长才接近 period
const base = computed(() => {
  const n = 120
  let sum = 0
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    sum += 1 / (1 + (ratio.value - 1) * (Math.sin(a) + 1) / 2)
  }
  return (Math.PI * 2 * (sum / n)) / (spin.value / 1000)
})

const root = ref<HTMLDivElement>()
const inner = ref<HTMLDivElement>()

let sets: { dot: HTMLElement; trails: HTMLElement[] }[] = []
let thetas: number[] = []
let hists: { t: number; a: number }[][] = []
let frame = 0
let last = 0
let stopped = false
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null

function speed(a: number) {
  return 1 + (ratio.value - 1) * (Math.sin(a) + 1) / 2
}

function place(el: HTMLElement, a: number, opacity: number) {
  const k = (Math.sin(a) + 1) / 2
  el.style.transform = \`translate(\${rx.value * Math.cos(a)}px, \${ry.value * Math.sin(a)}px) scale(\${0.55 + 0.45 * k})\`
  el.style.opacity = String(opacity)
}

// 残影取 70/140ms 前的角度，历史不够新时返回 null 让残影隐藏
function pastTheta(hist: { t: number; a: number }[], at: number): number | null {
  for (let i = hist.length - 1; i >= 1; i--) {
    if (hist[i - 1]!.t <= at && hist[i]!.t >= at) {
      const span = hist[i]!.t - hist[i - 1]!.t
      const r = span ? (at - hist[i - 1]!.t) / span : 1
      return hist[i - 1]!.a + (hist[i]!.a - hist[i - 1]!.a) * r
    }
  }
  return null
}

function reset() {
  thetas = sets.map((_, i) => -Math.PI / 2 + (i * Math.PI * 2) / sets.length)
  hists = sets.map(() => [])
  for (let i = 0; i < sets.length; i++) place(sets[i]!.dot, thetas[i]!, 0.6)
}

function tick(now: number) {
  frame = requestAnimationFrame(tick)
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  for (let i = 0; i < sets.length; i++) {
    const hist = hists[i]!
    thetas[i]! += base.value * speed(thetas[i]!) * dt
    hist.push({ t: now, a: thetas[i]! })
    while (hist.length > 2 && hist[0]!.t < now - 180) hist.shift()
    place(sets[i]!.dot, thetas[i]!, 0.6 + 0.4 * (Math.sin(thetas[i]!) + 1) / 2)
    for (let j = 0; j < sets[i]!.trails.length; j++) {
      const trail = sets[i]!.trails[j]!
      const a = pastTheta(hist, now - (j + 1) * 70)
      if (a == null) trail.style.opacity = '0'
      else place(trail, a, j === 0 ? 0.35 : 0.18)
    }
  }
}

function start() {
  if (stopped || frame) return
  reset()
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function renderStatic() {
  // 减弱动态：不绕圈，只把小点摆在近端（下半轨）
  for (let i = 0; i < sets.length; i++) {
    place(sets[i]!.dot, Math.PI / 2, 1)
    for (const trail of sets[i]!.trails) trail.style.opacity = '0'
  }
}

// 外部结束加载：沿当前轨道 240ms 减速收进中心并淡出
function stop() {
  if (stopped) return
  stopped = true
  cancelAnimationFrame(frame)
  frame = 0
  io?.disconnect()
  ro?.disconnect()
  for (const s of sets) {
    for (const el of [s.dot, ...s.trails]) {
      el.style.transition =
        'transform 240ms cubic-bezier(0.22, 0.61, 0.36, 1), opacity 240ms cubic-bezier(0.22, 0.61, 0.36, 1)'
      requestAnimationFrame(() => {
        el.style.transform = 'translate(0, 0) scale(0.4)'
        el.style.opacity = '0'
      })
    }
  }
}

defineExpose({ stop })

onMounted(() => {
  sets = [...root.value!.querySelectorAll<HTMLElement>('.fx-orbit__set')].map((s) => ({
    dot: s.querySelector<HTMLElement>('.fx-orbit__dot')!,
    trails: [...s.querySelectorAll<HTMLElement>('.fx-orbit__trail')],
  }))
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    renderStatic()
    return
  }
  // 组件被滚出视口时停掉 rAF，重新可见时从远端顶部重新开始
  io = new IntersectionObserver((entries) => {
    if (entries[0]?.isIntersecting) start()
    else if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  io.observe(root.value!)
  // 容器宽度不够时整体等比缩放，轨道不溢出
  ro = new ResizeObserver(() => {
    const w = root.value!.clientWidth
    inner.value!.style.transform = \`scale(\${Math.min(1, w / fitW.value)})\`
  })
  ro.observe(root.value!)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  io?.disconnect()
  ro?.disconnect()
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-orbit"
    role="img"
    aria-label="加载中"
    :style="{ width: \`\${fitW}px\`, height: \`\${fitH}px\` }"
  >
    <div ref="inner" class="fx-orbit__inner">
      <span class="fx-orbit__orbit" :style="{ width: \`\${rx * 2}px\`, height: \`\${ry * 2}px\` }"></span>
      <span class="fx-orbit__center"></span>
      <span v-for="i in count" :key="i" class="fx-orbit__set" aria-hidden="true">
        <span class="fx-orbit__trail"></span>
        <span class="fx-orbit__trail fx-orbit__trail--far"></span>
        <span class="fx-orbit__dot"></span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.fx-orbit {
  position: relative;
  display: inline-block;
  max-width: 100%;
}
.fx-orbit__inner {
  position: absolute;
  inset: 0;
}
.fx-orbit__orbit {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
}
.fx-orbit__center {
  position: absolute;
  left: calc(50% - 3px);
  top: calc(50% - 3px);
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--fx-ink, #16181d);
}
.fx-orbit__set {
  position: absolute;
  inset: 0;
}
.fx-orbit__dot,
.fx-orbit__trail {
  position: absolute;
  left: calc(50% - 4px);
  top: calc(50% - 4px);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--fx-accent, #e5482d);
  will-change: transform, opacity;
}
@media (prefers-reduced-motion: reduce) {
  .fx-orbit__dot,
  .fx-orbit__trail {
    transition: none !important;
  }
}
</style>
`;export{e as default};