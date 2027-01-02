var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 碎片数量，决定放射密度；小于 6 或大于 24 时自动限制到 6～24 */
    shards?: number
    /** 碎片向外炸开的最大距离，单位 px；小于 40 时光束长度保底 48px */
    radius?: number
    /** 节奏倍率；1 为默认，2 更快，0.5 更慢 */
    speed?: number
    /** 抖动幅度，单位 px；0 关闭抖动 */
    jitter?: number
  }>(),
  { shards: 12, radius: 120, speed: 1, jitter: 3 },
)

const root = ref<HTMLDivElement>()
const size = ref({ w: 0, h: 0 })
const phase = ref<'idle' | 'shake' | 'out' | 'back'>('idle')
const beamOn = ref(false)

let animating = false
let dirtySize = false
let lastFire = 0
let prevC: number | null = null
let scrollTarget: EventTarget | null = null
let raf = 0
let ro: ResizeObserver | null = null
let mql: MediaQueryList | null = null
const timers: number[] = []

const n = computed(() => {
  const raw = Number.isFinite(props.shards) ? Math.round(props.shards) : 12
  return Math.min(24, Math.max(6, raw))
})
const spd = computed(() => Math.max(0.2, props.speed || 1))
const beamLen = computed(() => (props.radius < 40 ? 48 : props.radius * 1.2))

// 各阶段时长都除 speed；out/back 的时长与缓动走 CSS 变量，交给 transition
const rootStyle = computed(() => ({
  '--jit': \`\${props.jitter}px\`,
  '--shake-dur': \`\${Math.round(160 / spd.value)}ms\`,
  ...(phase.value === 'out'
    ? { '--sdur': \`\${Math.round(320 / spd.value)}ms\`, '--sease': 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    : phase.value === 'back'
      ? { '--sdur': \`\${Math.round(420 / spd.value)}ms\`, '--sease': 'cubic-bezier(0.16, 1, 0.3, 1)' }
      : { '--sdur': '0ms', '--sease': 'linear' }),
}))

// 等角度楔形：中心 + 两个远角点裁出扇区，相邻扇区共用边所以拼合无缝（角度外扩抵消抗锯齿细缝）
const geom = computed(() => {
  const { w, h } = size.value
  const hw = w / 2
  const hh = h / 2
  const step = (Math.PI * 2) / n.value
  const far = Math.hypot(w, h) * 2
  return Array.from({ length: n.value }, (_, i) => {
    const a0 = i * step - Math.PI / 2 - 0.012
    const a1 = (i + 1) * step - Math.PI / 2 + 0.012
    const mid = (a0 + a1) / 2
    // 旋转缩放绕碎片重心：重心取沿中心角到容器边距离的一半
    const edge = Math.min(hw / Math.max(0.15, Math.abs(Math.cos(mid))), hh / Math.max(0.15, Math.abs(Math.sin(mid))))
    return {
      clip: \`polygon(50% 50%, \${(hw + Math.cos(a0) * far).toFixed(1)}px \${(hh + Math.sin(a0) * far).toFixed(1)}px, \${(hw + Math.cos(a1) * far).toFixed(1)}px \${(hh + Math.sin(a1) * far).toFixed(1)}px)\`,
      ox: \`\${(hw + Math.cos(mid) * edge * 0.5).toFixed(1)}px \${(hh + Math.sin(mid) * edge * 0.5).toFixed(1)}px\`,
      dx: \`\${(Math.cos(mid) * props.radius).toFixed(1)}px\`,
      dy: \`\${(Math.sin(mid) * props.radius).toFixed(1)}px\`,
      rot: \`\${i % 2 ? 8 : -8}deg\`,
    }
  })
})

const SPARKS = [20, 40, 60, 80]

function shardStyle(i: number) {
  const g = geom.value[i]!
  const out = phase.value === 'out'
  return {
    clipPath: g.clip,
    transformOrigin: g.ox,
    '--dx': out ? g.dx : '0px',
    '--dy': out ? g.dy : '0px',
    '--rot': out ? g.rot : '0deg',
    '--sc': out ? '0.96' : '1',
  }
}

function after(ms: number, fn: () => void) {
  timers.push(setTimeout(fn, ms))
}

function fire() {
  const s = spd.value
  lastFire = Date.now()
  animating = true
  const burst = () => {
    phase.value = 'out'
    beamOn.value = true
    after(140 / s, () => (beamOn.value = false))
    after(320 / s + 120 / s, () => (phase.value = 'back'))
    after(320 / s + 120 / s + 420 / s, () => {
      phase.value = 'idle'
      animating = false
      // 动画期间改过尺寸就此刻重算，当前动画已按旧尺寸走完
      if (dirtySize) {
        dirtySize = false
        measure()
      }
    })
  }
  if (props.jitter > 0) {
    phase.value = 'shake'
    after(160 / s, burst)
  } else {
    burst()
  }
}

function check() {
  const el = root.value
  if (!el) return
  // 参考视口：内部滚动容器用自身，页面滚动用窗口
  let cy: number
  let zh: number
  if (scrollTarget instanceof Element) {
    const r = scrollTarget.getBoundingClientRect()
    cy = r.top + r.height / 2
    zh = r.height
  } else {
    cy = innerHeight / 2
    zh = innerHeight
  }
  const r = el.getBoundingClientRect()
  const c = r.top + r.height / 2
  const lo = cy - zh * 0.1
  const hi = cy + zh * 0.1
  // 滚轮步长大时一次滚动会直接跨过 ±10% 区域，跨过也算经过
  const crossed = prevC !== null && ((prevC < lo && c > hi) || (prevC > hi && c < lo))
  prevC = c // 动画进行中也照常记录，免得动画结束后把一次滚动误判成跨带
  if (!animating && !mql?.matches && ((c >= lo && c <= hi) || crossed) && Date.now() - lastFire >= 1200) fire()
}

function handleScroll(e: Event) {
  scrollTarget = e.target
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    check()
  })
}

function measure() {
  const el = root.value
  if (!el) return
  if (animating) {
    dirtySize = true
    return
  }
  const r = el.getBoundingClientRect()
  size.value = { w: r.width, h: r.height }
}

onMounted(() => {
  measure()
  const r = root.value!.getBoundingClientRect()
  prevC = r.top + r.height / 2 // 记录初始中心，但挂载本身不触发
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  ro = new ResizeObserver(measure)
  ro.observe(root.value!)
  // 捕获阶段监听：页面滚动和内部滚动容器的滚动都能收到
  window.addEventListener('scroll', handleScroll, true)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll, true)
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  ro?.disconnect()
  ro = null
  mql = null
  timers.forEach(clearTimeout)
  timers.length = 0
})
<\/script>

<template>
  <div ref="root" class="fx-rs" :class="{ 'fx-rs--live': phase === 'out' || phase === 'back' }" :style="rootStyle">
    <div class="fx-rs__stage" :class="{ 'fx-rs--shake': phase === 'shake' }">
      <div class="fx-rs__base"><slot /></div>
      <div v-for="(_, i) in geom" :key="i" class="fx-rs__shard" :style="shardStyle(i)" aria-hidden="true">
        <div class="fx-rs__face"><slot /></div>
      </div>
      <span
        v-if="beamOn"
        class="fx-rs__beam"
        :style="{ width: \`\${beamLen}px\`, '--beam-dur': \`\${Math.round(140 / spd)}ms\` }"
        aria-hidden="true"
      >
        <span v-for="p in SPARKS" :key="p" class="fx-rs__spark" :style="{ left: \`\${p}%\` }"></span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.fx-rs { position: relative; display: inline-block; }
.fx-rs__stage { position: relative; }
.fx-rs__base { position: relative; }
.fx-rs__face { position: relative; }
.fx-rs--shake { animation: fx-rs-shake var(--shake-dur, 160ms) cubic-bezier(0.45, 0, 0.55, 1); }
/* 两次水平抖动，对称曲线让来回力度一致 */
@keyframes fx-rs-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(var(--jit, 3px)); }
  75% { transform: translateX(calc(-1 * var(--jit, 3px))); }
}
/* 炸开瞬间整图切成碎片：底图让位，可见的只有拼合的碎片 */
.fx-rs--live .fx-rs__base { visibility: hidden; }
.fx-rs__shard {
  position: absolute; inset: 0; visibility: hidden;
  transform: translate(var(--dx, 0px), var(--dy, 0px)) rotate(var(--rot, 0deg)) scale(var(--sc, 1));
  transition: transform var(--sdur, 320ms) var(--sease, linear);
}
.fx-rs--live .fx-rs__shard { visibility: visible; }
.fx-rs__beam {
  position: absolute; top: 50%; left: 50%; z-index: 2; height: 2px; margin-top: -1px;
  transform: rotate(45deg); transform-origin: 0 50%;
  background: linear-gradient(to right, color-mix(in srgb, var(--fx-accent, #e5482d) 90%, transparent), color-mix(in srgb, var(--fx-accent, #e5482d) 35%, transparent));
  animation: fx-rs-beam var(--beam-dur, 140ms) cubic-bezier(0.2, 0, 0.2, 1) both;
}
@keyframes fx-rs-beam { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }
.fx-rs__spark { position: absolute; top: 0; width: 2px; height: 2px; background: var(--fx-accent, #e5482d); }
@media (prefers-reduced-motion: reduce) {
  .fx-rs--shake, .fx-rs__beam { animation: none; }
  .fx-rs__shard { transform: none; transition: none; }
}
</style>
`;export{e as default};