var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 光带数量；3 条最清楚，5 条更密，超过 5 容易糊成一片 */
    bands?: number
    /** 总色相跨度（度）；色相从强调色向两侧拉开，120 起才有极光分离感 */
    hueSpread?: number
    /** 速度倍率；1 表示主周期 16 秒，0 暂停 */
    speed?: number
    /** 起伏幅度倍率；0 只平移，1 是默认，1.5 更明显 */
    wave?: number
    /** 光带整体透明度；0.55 可保证中央文字可读 */
    opacity?: number
  }>(),
  { bands: 3, hueSpread: 160, speed: 1, wave: 1, opacity: 0.55 },
)

type Ticker = { cbs: Set<(dt: number) => void>; raf: number; last: number }

const root = ref<HTMLDivElement>()
// transform 要按容器实际像素换算，尺寸记在这里；主题色直接用 var() 写进渐变，切换主题自动跟着变
const size = ref({ w: 0, h: 0 })

// max(c, 0.12) 是饱和度兜底：主题强调色太灰时，带子不会淡成看不见的灰带
const layout = computed(() => {
  const { w, h } = size.value
  // 竖长容器里 10% 高的带子会叠糊：减到 3 条，中心间距不小于 18% 高
  const tall = w > 0 && h > w
  const n = Math.max(1, Math.round(props.bands))
  const cut = tall ? Math.min(n, 3) : n
  // 间距下限保证两条带之间留得住 12% 的底色空隙（间距 22% - 带高 10%）；竖长容器里放宽到 18%
  const step = cut > 1 ? Math.max(tall ? 18 : 22, 44 / (cut - 1)) : 0
  const list = []
  for (let i = 0; i < cut; i++) {
    const center = 50 + (i - (cut - 1) / 2) * step
    const hue = cut > 1 ? (i - (cut - 1) / 2) * (props.hueSpread / (cut - 1)) : 0
    list.push({
      top: \`calc(\${center}% - 5%)\`,
      // 色相偏移不带 deg：相对颜色里 h 解析成纯数字，写成 80deg 会让整条 background 失效
      background:
        \`linear-gradient(90deg, transparent, \` +
        \`oklch(from var(--fx-accent, #e5482d) l max(c, 0.12) calc(h \${hue < 0 ? '-' : '+'} \${Math.abs(hue).toFixed(2)})), \` +
        \`transparent)\`,
    })
  }
  return { list, w, h }
})

// 虚拟时间（秒）：speed 只缩放增量，暂停、隐藏、resize 都不重置，恢复后从当前相位继续
let phase = 0

function render() {
  const el = root.value
  if (!el) return
  const { list, w, h } = layout.value
  for (let i = 0; i < list.length; i++) {
    const band = el.children[i] as HTMLElement | undefined
    if (!band) continue
    // 相位按序号均分，各条错开呼吸，整屏不会同步起伏
    const ph = (i * Math.PI * 2) / list.length
    const x = Math.sin((phase / 16) * Math.PI * 2 + ph) * 0.1 * w
    const y = Math.sin((phase / 11) * Math.PI * 2 + ph) * 0.04 * props.wave * h
    const rot = -12 + Math.sin((phase / 20) * Math.PI * 2 + ph) * 2 * props.wave
    // 先竖移再旋转，最后的 translateX 才沿带子长轴走
    band.style.transform = \`translateY(\${y.toFixed(2)}px) rotate(\${rot.toFixed(2)}deg) translateX(\${x.toFixed(2)}px)\`
  }
}

let stopTicker: (() => void) | null = null
let ro: ResizeObserver | null = null
let io: IntersectionObserver | null = null
let mq: MediaQueryList | null = null
let shown = true

function subscribe() {
  if (stopTicker) return
  // 同页多个极光实例共用一个 rAF，最后一个卸载时关掉，不留后台空转
  const g = globalThis as { __fxAurora?: Ticker }
  const tk = (g.__fxAurora ??= { cbs: new Set(), raf: 0, last: 0 })
  const cb = (dt: number) => {
    if (!shown || props.speed <= 0) return
    phase += dt * props.speed
    render()
  }
  tk.cbs.add(cb)
  if (!tk.raf) {
    tk.last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - tk.last) / 1000) // 后台标签页回来后不跳相位
      tk.last = now
      tk.cbs.forEach((f) => f(dt))
      tk.raf = tk.cbs.size ? requestAnimationFrame(loop) : 0
    }
    tk.raf = requestAnimationFrame(loop)
  }
  stopTicker = () => {
    tk.cbs.delete(cb)
    if (!tk.cbs.size && tk.raf) {
      cancelAnimationFrame(tk.raf)
      tk.raf = 0
    }
    stopTicker = null
  }
}

function onMotion() {
  if (mq?.matches) stopTicker?.()
  else subscribe()
}

onMounted(() => {
  const el = root.value
  if (!el) return
  mq = matchMedia('(prefers-reduced-motion: reduce)')
  ro = new ResizeObserver((entries) => {
    const r = entries[0]!.contentRect
    size.value = { w: r.width, h: r.height }
    render() // 重新换算位置，phase 保持不动
  })
  ro.observe(el)
  io = new IntersectionObserver((entries) => {
    shown = entries[0]!.isIntersecting
  })
  io.observe(el)
  mq.addEventListener('change', onMotion)
  if (!mq.matches) subscribe()
  render()
})

onBeforeUnmount(() => {
  stopTicker?.()
  ro?.disconnect()
  io?.disconnect()
  mq?.removeEventListener('change', onMotion)
})
<\/script>

<template>
  <div ref="root" class="fx-aurora" :style="{ opacity }" aria-hidden="true">
    <div v-for="(b, i) in layout.list" :key="i" class="fx-aurora__band" :style="b" />
  </div>
</template>

<style scoped>
.fx-aurora {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.fx-aurora__band {
  position: absolute;
  left: -15%;
  width: 130%;
  height: 10%;
  border-radius: 999px;
  transform: rotate(-12deg);
  will-change: transform;
}
@media (prefers-reduced-motion: reduce) {
  .fx-aurora__band {
    will-change: auto;
  }
}
</style>
`;export{e as default};