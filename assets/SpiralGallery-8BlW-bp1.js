var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 卡片数量，建议 8 到 16；数量决定相邻卡片的角度差 */
    count?: number
    /** 螺旋带半径，单位 px；越大侧边卡片后退越明显 */
    radius?: number
    /** 相邻卡片沿 Y 轴的螺旋错开距离，单位 px；越大螺旋感越强 */
    pitch?: number
    /** 滚动到旋转角度的灵敏度；0.5 更慢，2 更快 */
    sensitivity?: number
    /** 停止滚动后是否吸附到最近卡片 */
    snap?: boolean
  }>(),
  { count: 12, radius: 180, pitch: 18, sensitivity: 1, snap: true },
)

const emit = defineEmits<{ change: [index: number] }>()

// 少于 3 张时相邻角度差超过 120°，螺旋带上会出现空洞
const n = computed(() => Math.max(3, Math.round(props.count)))
const step = computed(() => 360 / n.value)

const current = ref(0)
const root = ref<HTMLDivElement>()
let cardEls: (HTMLElement | null)[] = []
let angle = 0, vel = 0, frame = 0, snapping = false
let snapFrom = 0, snapTo = 0, snapStart = 0
let reduce = false, boxW = 0, boxH = 0, touchY = 0
let mq: MediaQueryList | null = null
let mqHandler: ((e: MediaQueryListEvent) => void) | null = null
let ro: ResizeObserver | null = null

const norm = (a: number) => { const x = ((a % 360) + 360) % 360; return x > 180 ? x - 360 : x }
// 收尾吸附的过冲曲线，峰值约 5%，远小于半格角度差，不会甩过头
const backOut = (t: number) => { const u = t - 1; return 1 + 2.2 * u * u * u + 1.2 * u * u }
const setCard = (i: number, el: Element | null) => { cardEls[i] = el as HTMLElement | null }

function draw() {
  const st = step.value
  // 窄容器里按原值画会把侧边卡片甩出可视区，所以按容器尺寸收一圈
  const r = Math.min(props.radius, boxW * 0.45)
  const p = Math.min(props.pitch, boxH * 0.12)
  for (let i = 0; i < cardEls.length; i++) {
    const el = cardEls[i]
    if (!el) continue
    const rel = norm(i * st - angle)
    const e = Math.abs(rel) / st
    const s = Math.max(0.4, 1 / (1 + 0.39 * e))
    // 转到侧面附近彻底淡出，配合 backface-visibility 看不到卡片背面
    const o = s * Math.min(1, Math.max(0, (90 - Math.abs(rel)) / 30))
    el.style.transform = \`translateY(\${((rel / st) * p).toFixed(2)}px) rotateY(\${rel.toFixed(2)}deg) translateZ(\${r.toFixed(1)}px) scale(\${s.toFixed(3)})\`
    el.style.opacity = o.toFixed(3)
    el.style.zIndex = String(Math.round(o * 1000))
    el.style.filter = reduce || e < 0.5 ? 'none' : \`blur(\${Math.min(3, e).toFixed(1)}px)\`
  }
  const cur = ((Math.round(angle / st) % n.value) + n.value) % n.value
  if (cur !== current.value) {
    current.value = cur
    emit('change', cur)
  }
}

function startSnap(now: number) {
  const st = step.value
  // 按最短角度差吸附，跨 0° 边界时不从 359° 绕远路回 1°
  const d = Math.round(angle / st) * st - angle
  if (Math.abs(d) < 0.5) return
  snapFrom = angle
  snapTo = angle + d
  snapStart = now
  snapping = true
}

function loop(now: number) {
  if (snapping) {
    const t = Math.min(1, (now - snapStart) / 480)
    angle = snapFrom + (snapTo - snapFrom) * backOut(t)
    if (t === 1) snapping = false
  } else {
    angle += vel
    vel *= 0.94
    if (Math.abs(vel) < 0.08) {
      vel = 0
      if (props.snap) startSnap(now)
    }
  }
  angle = ((angle % 360) + 360) % 360
  draw()
  // 速度和吸附都停了就交还帧循环，不留空转
  frame = snapping || Math.abs(vel) >= 0.08 ? requestAnimationFrame(loop) : 0
}

function scrollBy(inc: number) {
  if (reduce) {
    // 减弱动态时不要惯性和过冲，一步吸到最近卡片
    angle = norm(Math.round((angle + inc) / step.value) * step.value)
    draw()
    return
  }
  // 吸附中途再滚动：立即取消吸附，用新增量接管角度和速度
  snapping = false
  // 限幅防止快速滚动时卡片穿模；多次滚动的增量在速度上叠加
  vel = Math.max(-18, Math.min(18, vel + inc))
  if (!frame) frame = requestAnimationFrame(loop)
}

function onWheel(e: WheelEvent) {
  e.preventDefault()
  scrollBy(e.deltaY * 0.35 * props.sensitivity)
}

function onTouchStart(e: TouchEvent) {
  touchY = e.touches[0]!.clientY
}

function onTouchMove(e: TouchEvent) {
  e.preventDefault()
  const y = e.touches[0]!.clientY
  const dy = touchY - y
  touchY = y
  scrollBy(dy * 0.35 * props.sensitivity)
}

function onKey(e: KeyboardEvent) {
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!d) return
  e.preventDefault()
  scrollBy(d * step.value * 0.6 * props.sensitivity)
}

onMounted(() => {
  const el = root.value!
  boxW = el.clientWidth
  boxH = el.clientHeight
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduce = mq.matches
  mqHandler = (e) => { reduce = e.matches; draw() }
  mq.addEventListener('change', mqHandler)
  ro = new ResizeObserver(() => {
    boxW = el.clientWidth
    boxH = el.clientHeight
    draw()
  })
  ro.observe(el)
  draw()
})

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
  if (mq && mqHandler) mq.removeEventListener('change', mqHandler)
  ro?.disconnect()
})
<\/script>

<template>
  <div ref="root" class="fx-spiral" tabindex="0" aria-label="螺旋画廊，按左右方向键切换"
    @wheel="onWheel" @touchstart="onTouchStart" @touchmove="onTouchMove" @keydown="onKey">
    <div class="fx-spiral__band">
      <div v-for="i in n" :key="i" :ref="(el) => setCard(i - 1, el as Element | null)"
        class="fx-spiral__card" :class="{ 'is-current': current === i - 1 }"
        :data-tone="i % 3" aria-hidden="true">
        <span class="fx-spiral__no">{{ String(i).padStart(2, '0') }}</span>
        <span class="fx-spiral__mark"></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-spiral {
  position: relative;
  width: 100%;
  height: 240px;
  perspective: 900px;
  overflow: hidden;
  touch-action: none;
  outline: none;
  border-radius: 12px;
}
.fx-spiral:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-spiral__band {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}
.fx-spiral__card {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 116px;
  height: 88px;
  margin: -44px 0 0 -58px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 30%, var(--fx-surface, #fff));
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.14);
  backface-visibility: hidden;
  will-change: transform, opacity;
}
/* 三档色调只用线条色和强调色往底色里兑，画面保持单色系 */
.fx-spiral__card[data-tone='1'] {
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 14%, var(--fx-surface, #fff));
}
.fx-spiral__card[data-tone='2'] {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, var(--fx-surface, #fff));
}
.fx-spiral__card.is-current {
  border-color: var(--fx-accent, #e5482d);
  border-width: 2px;
}
.fx-spiral__no {
  font-size: 22px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
  font-variant-numeric: tabular-nums;
}
.fx-spiral__mark {
  align-self: flex-end;
  width: 18px;
  height: 18px;
  background: var(--fx-accent, #e5482d);
}
.fx-spiral__card[data-tone='1'] .fx-spiral__mark {
  border-radius: 50%;
}
.fx-spiral__card[data-tone='2'] .fx-spiral__mark {
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}
@media (prefers-reduced-motion: reduce) {
  .fx-spiral__card {
    filter: none !important;
  }
}
</style>
`;export{e as default};