var e=`<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 细线数量，建议 1 到 8，0 表示不画 */
    lineCount?: number
    /** 每条线上下起伏的最大距离，单位 px；0 时线条保持水平 */
    amplitude?: number
    /** 相邻波峰间距，单位 px；容器放不下两个波峰时自动缩到一半宽 */
    wavelength?: number
    /** 波形平移一个完整波长所需毫秒数；0 时波形静止 */
    duration?: number
    /** 相邻线条之间的相位差，弧度，决定几条线是否错落起伏 */
    phaseStep?: number
  }>(),
  { lineCount: 4, amplitude: 18, wavelength: 240, duration: 9000, phaseStep: 0.7 },
)

const root = ref<HTMLDivElement>()
const svg = ref<SVGSVGElement>()
let raf = 0
// 累计时间而不是绝对时间：暂停/恢复、切标签页回来都接着往下走，不跳回起点
let elapsed = 0
let lastT = 0
let paused = false
let visible = true
let ro: ResizeObserver | undefined
let io: IntersectionObserver | undefined
let mq: MediaQueryList | undefined
const size = { w: 0, h: 0 }

function render() {
  const el = svg.value
  if (!el || size.w <= 0 || size.h <= 0) return
  const n = Math.max(0, Math.floor(props.lineCount))
  const paths = el.querySelectorAll('path')
  const wl = Math.max(8, Math.min(props.wavelength, size.w / 2))
  const amp = Math.max(0, props.amplitude)
  const dur = Math.max(0, props.duration)
  // duration 为 0 时 shift 恒为 0、呼吸停在满幅，波形定格
  const shift = dur > 0 ? (elapsed / dur) * wl : 0
  const breathe = dur > 0 ? (elapsed / (dur * 0.6)) * Math.PI * 2 : Math.PI / 2
  for (let i = 0; i < paths.length && i < n; i++) {
    const y0 = (size.h * (i + 1)) / (n + 1)
    // 振幅在 0.75~1 倍之间缓慢呼吸，让几条线不是机械重复
    const a = amp * (0.875 + 0.125 * Math.sin(breathe + i * props.phaseStep))
    const ph = i * props.phaseStep
    const parts: string[] = []
    // 左右各多画一个波长，平移时边缘不出现空白
    for (let x = -wl; x <= size.w + wl; x += 8) {
      const y = y0 + a * Math.sin(((x + shift) / wl) * Math.PI * 2 + ph)
      parts.push(\`\${x.toFixed(1)} \${y.toFixed(1)}\`)
    }
    paths[i]!.setAttribute('d', 'M' + parts.join('L'))
  }
}

function canRun() {
  return visible && !paused && !!mq && !mq.matches && props.duration > 0
}

function syncLoop() {
  if (canRun()) {
    if (!raf) {
      lastT = 0
      raf = requestAnimationFrame(tick)
    }
  } else {
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    render()
  }
}

function tick(now: number) {
  if (!lastT) lastT = now
  elapsed += now - lastT
  lastT = now
  render()
  raf = requestAnimationFrame(tick)
}

function onMqChange() {
  syncLoop()
}

onMounted(() => {
  const el = root.value!
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  mq.addEventListener('change', onMqChange)
  const measure = () => {
    const r = el.getBoundingClientRect()
    size.w = r.width
    size.h = r.height
    render()
  }
  measure()
  ro = new ResizeObserver(measure)
  ro.observe(el)
  io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true
    syncLoop()
  })
  io.observe(el)
  syncLoop()
})

// 参数变化后等 v-for 把 path 补上再重画，暂停状态下也能看到新参数
watch(
  () => [props.lineCount, props.amplitude, props.wavelength, props.duration, props.phaseStep],
  () => nextTick(syncLoop),
)

defineExpose({
  pause() {
    paused = true
    syncLoop()
  },
  resume() {
    paused = false
    syncLoop()
  },
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  ro?.disconnect()
  io?.disconnect()
  mq?.removeEventListener('change', onMqChange)
})
<\/script>

<template>
  <!-- 纯装饰背景层：绝对定位铺满父容器，线条由 JS 逐帧写 d，颜色走 CSS 变量随主题变 -->
  <div ref="root" class="fx-wave" aria-hidden="true">
    <svg ref="svg" class="fx-wave__svg" width="100%" height="100%">
      <path v-for="i in lineCount" :key="i" class="fx-wave__line" fill="none" />
    </svg>
  </div>
</template>

<style scoped>
.fx-wave {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.fx-wave__svg {
  display: block;
}
.fx-wave__line {
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 20%, transparent);
  stroke-width: 1.5;
  stroke-linecap: round;
}
</style>
`;export{e as default};