var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 每秒移动像素，0 表示静止 */
    speed?: number
    /** 两份内容之间的空白宽度 */
    gap?: number
    /** 是否从右向左改为从左向右 */
    reverse?: boolean
    /** 悬停是否减速停下 */
    pauseOnHover?: boolean
  }>(),
  { speed: 60, gap: 32, reverse: false, pauseOnHover: true },
)

const root = ref<HTMLDivElement>()
const track = ref<HTMLDivElement>()
const copies = ref(2)

// offset 始终保持在 [0, unit)，到界回绕，位置不跳变；速度渐变在 rAF 里按 dt 算
let unit = 0
let offset = 0
let current = 0
let raf = 0
let last = 0
let rampDur = 0
let rampFrom = 0
let rampTo = 0
let rampStart = 0
let rampOut = true
let hovering = false
let reduced = false
let mq: MediaQueryList | null = null
let ro: ResizeObserver | null = null

function measure() {
  const first = track.value?.firstElementChild as HTMLElement | null
  if (!root.value || !first) return
  unit = first.offsetWidth + props.gap
  // 文本比容器窄时补份数，保证任意回绕位置都能铺满可视区；封顶防极端窄 gap 时失控
  copies.value = unit > 0 ? Math.min(12, Math.max(2, Math.ceil(root.value.clientWidth / unit) + 1)) : 1
}

function targetSpeed() {
  if (reduced || (hovering && props.pauseOnHover)) return 0
  return Math.max(0, props.speed)
}

function tick(ts: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(0.05, (ts - last) / 1000)
  last = ts
  if (rampDur > 0) {
    const p = Math.min(1, (ts - rampStart) / rampDur)
    // 停下用 easeOutCubic，恢复用 easeInCubic
    const e = rampOut ? 1 - (1 - p) ** 3 : p ** 3
    current = rampFrom + (rampTo - rampFrom) * e
    if (p >= 1) rampDur = 0
  } else {
    current = targetSpeed()
  }
  if (unit > 0 && current > 0) {
    offset = (offset + current * dt) % unit
  }
  const el = track.value
  if (el) {
    // reverse 时镜像：起点挪到 -unit，位移增大就是往右走
    const x = props.reverse ? offset - unit : -offset
    el.style.transform = \`translate3d(\${x}px, 0, 0)\`
  }
}

function startLoop() {
  if (raf) return
  last = performance.now()
  current = targetSpeed()
  raf = requestAnimationFrame(tick)
}

function stopLoop() {
  cancelAnimationFrame(raf)
  raf = 0
}

function beginRamp(to: number) {
  rampFrom = current
  rampTo = to
  rampOut = to < current
  // 减速 240ms、恢复 320ms，起点是当前速度，中途来回切不跳速
  rampDur = to === 0 ? 240 : 320
  rampStart = performance.now()
}

function setHover(on: boolean) {
  if (hovering === on) return
  hovering = on
  const to = targetSpeed()
  if (to !== current) beginRamp(to)
}

function onMotionChange() {
  reduced = mq?.matches ?? false
  if (reduced) {
    stopLoop()
    current = 0
    const el = track.value
    if (el) el.style.transform = ''
  } else {
    startLoop()
  }
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMotionChange)
  measure()
  ro = new ResizeObserver(measure)
  ro.observe(root.value!)
  if (!reduced) startLoop()
})

onBeforeUnmount(() => {
  stopLoop()
  ro?.disconnect()
  mq?.removeEventListener('change', onMotionChange)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-marquee"
    @pointerenter="setHover(true)"
    @pointerleave="setHover(false)"
  >
    <div ref="track" class="fx-marquee__track" :style="{ gap: \`\${gap}px\` }">
      <span
        v-for="i in copies"
        :key="i"
        class="fx-marquee__copy"
        :aria-hidden="i > 1 ? 'true' : undefined"
      >
        <slot />
        <span
          v-if="i < copies"
          class="fx-marquee__dots"
          aria-hidden="true"
          :style="{ left: \`calc(100% + \${gap / 2}px)\` }"
        >
          <i /><i />
        </span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.fx-marquee {
  overflow: hidden;
  width: 100%;
  max-width: 100%;
  /* 里面的轨道很宽，不压掉自动最小尺寸会撑破外层网格 */
  min-width: 0;
  /* 组件自身宽度不随内容（轨道）变化，否则 ResizeObserver 会来回振荡 */
  contain: inline-size;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  white-space: nowrap;
}
.fx-marquee__track {
  display: flex;
  align-items: center;
  width: max-content;
  will-change: transform;
}
.fx-marquee__copy {
  position: relative;
  flex-shrink: 0;
}
.fx-marquee__dots {
  position: absolute;
  top: 50%;
  display: flex;
  gap: 6px;
  transform: translate(-50%, -50%);
}
.fx-marquee__dots i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--fx-line, #d9dce1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-marquee__track {
    transform: none;
  }
}
</style>
`;export{e as default};