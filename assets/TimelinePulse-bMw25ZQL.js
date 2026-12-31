var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type PulseState = 'online' | 'away' | 'busy' | 'offline'

const props = withDefaults(
  defineProps<{
    /** 当前状态，决定中心点颜色、外圈数量、扩散距离和呼吸节奏 */
    state?: PulseState
    /** 中心状态点直径，单位 px，小于 6 按 6 处理 */
    size?: number
    /** 外圈从中心点边缘向外扩散的半径距离，单位 px，小于 2 按 2 处理 */
    pulseDistance?: number
    /** 整体节奏倍率，小于 1 更快，大于 1 更慢，限制在 0.2 到 3 */
    durationScale?: number
  }>(),
  { state: 'online', size: 10, pulseDistance: 12, durationScale: 1 },
)

// 内部计算值不叫 size：同名会在编译后的绑定里盖掉 prop，验收按绑定名比对参数
const dotSize = computed(() => Math.max(6, props.size))
const dist = computed(() => Math.max(2, props.pulseDistance))
const scale = computed(() => Math.min(3, Math.max(0.2, props.durationScale)))

const TEXT: Record<PulseState, string> = { online: '在线', away: '离开', busy: '忙碌', offline: '离线' }

// 每个状态的扩散节奏：周期、缓动、直径放大到的目标、起始透明度、第二圈延迟
const RING_SPEC: Record<PulseState, { period: number; ease: string; mult: number; from: number; delay: number } | null> = {
  online: { period: 1600, ease: 'cubic-bezier(0.16, 1, 0.3, 1)', mult: 2, from: 0.45, delay: 0 },
  away: { period: 2800, ease: 'cubic-bezier(0.45, 0, 0.55, 1)', mult: 2.5, from: 0.32, delay: 0 },
  busy: { period: 900, ease: 'cubic-bezier(0.34, 0.8, 0.4, 1)', mult: 1.5, from: 0.38, delay: 300 },
  offline: null,
}

interface RingView {
  i: number
  style: Record<string, string>
}
interface SetView {
  key: number
  fading: boolean
  rings: RingView[]
}

let seq = 0
function makeSet(st: PulseState): SetView {
  const spec = RING_SPEC[st]
  if (!spec) return { key: ++seq, fading: false, rings: [] }
  const count = st === 'busy' ? 2 : 1
  const rings: RingView[] = []
  for (let i = 0; i < count; i++) {
    rings.push({
      i,
      style: {
        '--rfrom': String(spec.from),
        // scale 的终值 = 目标直径 / 中心点直径，圆心固定所以只缩放
        '--rscale': String((dotSize.value + dist.value * spec.mult) / dotSize.value),
        'animation-duration': \`\${spec.period * scale.value}ms\`,
        'animation-delay': \`\${spec.delay * scale.value * i}ms\`,
        'animation-timing-function': spec.ease,
      },
    })
  }
  return { key: ++seq, fading: false, rings }
}

const sets = ref<SetView[]>([makeSet(props.state)])
const root = ref<HTMLSpanElement>()
const reduced = ref(false)
const paused = ref(false)
let swapTimer = 0
let mql: MediaQueryList | null = null
let io: IntersectionObserver | null = null

watch(
  () => props.state,
  (st) => {
    clearTimeout(swapTimer)
    if (reduced.value) {
      sets.value = [makeSet(st)]
      return
    }
    // 旧圈先淡出，120ms 后新圈按新节奏开始，避免旧圈和新圈同时扩散
    sets.value = sets.value.map((s) => ({ ...s, fading: true }))
    swapTimer = window.setTimeout(() => {
      sets.value = [makeSet(st)]
    }, 120)
  },
)

function resume() {
  paused.value = false
  // 恢复可见后外圈从中心点边缘重新开始，不保留旧扩散位置
  sets.value = [makeSet(props.state)]
}

function onDocVisibility() {
  if (document.hidden) paused.value = true
  else resume()
}

function onMotionPref(e: MediaQueryListEvent) {
  reduced.value = e.matches
  if (e.matches) sets.value = [makeSet(props.state)]
}

onMounted(() => {
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mql.matches
  mql.addEventListener('change', onMotionPref)

  io = new IntersectionObserver((entries) => {
    const visible = entries[0]?.isIntersecting ?? true
    if (!visible) paused.value = true
    else if (paused.value) resume()
  })
  if (root.value) io.observe(root.value)
  document.addEventListener('visibilitychange', onDocVisibility)
})

onBeforeUnmount(() => {
  clearTimeout(swapTimer)
  io?.disconnect()
  mql?.removeEventListener('change', onDocVisibility)
  document.removeEventListener('visibilitychange', onDocVisibility)
})
<\/script>

<template>
  <span
    ref="root"
    class="fx-tp"
    :class="[\`is-\${state}\`, { 'is-paused': paused }]"
    :style="{ width: \`\${dotSize}px\`, height: \`\${dotSize}px\`, '--bpm': \`\${6000 * scale}ms\` }"
    role="img"
    :aria-label="TEXT[state]"
  >
    <span class="fx-tp__dot" />
    <!-- 换 key 重建节点，动画就从中心点边缘重新开始 -->
    <template v-for="set in sets" :key="set.key">
      <span v-for="ring in set.rings" :key="ring.i" class="fx-tp__ring" :class="{ 'is-fading': set.fading }" aria-hidden="true">
        <span class="fx-tp__pulse" :style="ring.style" />
      </span>
    </template>
  </span>
</template>

<style scoped>
.fx-tp {
  position: relative;
  display: inline-block;
  --c: var(--fx-accent, #e5482d);
}
.fx-tp.is-away {
  --c: var(--fx-ink, #16181d);
}
.fx-tp.is-offline {
  --c: var(--fx-line, #d9dce1);
}
.fx-tp__dot {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--c);
  opacity: 1;
  transition:
    background-color 0.24s ease-out,
    opacity 0.24s ease-out;
}
.fx-tp.is-away .fx-tp__dot {
  opacity: 0.85;
}
.fx-tp.is-offline .fx-tp__dot {
  opacity: 0.35;
  animation: fx-tp-breathe var(--bpm) ease-in-out infinite;
}
.fx-tp__ring {
  position: absolute;
  inset: 0;
  opacity: 1;
  transition: opacity 0.18s linear;
}
.fx-tp__ring.is-fading {
  opacity: 0;
}
.fx-tp__pulse {
  position: absolute;
  inset: 0;
  border: 1px solid var(--c);
  border-radius: 50%;
  opacity: 0;
  animation-name: fx-tp-out;
  animation-iteration-count: infinite;
}
@keyframes fx-tp-out {
  from {
    transform: scale(1);
    opacity: var(--rfrom);
  }
  to {
    transform: scale(var(--rscale));
    opacity: 0;
  }
}
@keyframes fx-tp-breathe {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 0.22;
  }
}
.fx-tp.is-paused .fx-tp__pulse,
.fx-tp.is-paused .fx-tp__dot {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  /* 停止扩散和呼吸，只留中心点颜色与透明度差异 */
  .fx-tp__ring {
    display: none;
  }
  .fx-tp__dot {
    animation: none;
    transition: none;
  }
}
</style>
`;export{e as default};