var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 斜切方向，CSS 渐变角：0 向上、90 向右 */
    angle?: number
    /** 擦开和恢复各用的时长，毫秒 */
    duration?: number
    /** 擦开和恢复共用的缓动曲线 */
    easing?: string
    /** 边界细线宽度，像素；0 不显示 */
    lineWidth?: number
  }>(),
  { angle: 35, duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', lineWidth: 2 },
)

const root = ref<HTMLButtonElement>()
const progress = ref(0)
const frameSize = ref<{ w: number; h: number } | null>(null)
const frameStyle = computed(() => (frameSize.value ? { height: \`\${frameSize.value.h}px\` } : undefined))

// CSS 渐变线长正好等于图片四角在 angle 方向上的投影跨度，
// 所以按渐变百分比从 -10% 扫到 110%，任何角度（含 0/90/180）边界都从图片外侧起、到外侧止
const edge = computed(() => -0.1 + progress.value * 1.2)
// 细线限制在短边 12% 以内，容器很小或参数过大时都不会盖满画面
const shownLine = computed(() =>
  Math.max(0, Math.min(props.lineWidth, (frameSize.value ? Math.min(frameSize.value.w, frameSize.value.h) * 0.12 : props.lineWidth))),
)

let reveal = 0 // 当前进度 0~1
let frame = 0
let from = 0
let to = 0
let startTime = 0
let reduced = false
let ro: ResizeObserver | null = null
let sizeFrame = 0

function parseEasing(easing: string): (t: number) => number {
  const m = easing.match(/cubic-bezier\\(\\s*([-\\d.e+]+)\\s*,\\s*([-\\d.e+]+)\\s*,\\s*([-\\d.e+]+)\\s*,\\s*([-\\d.e+]+)\\s*\\)/i)
  if (!m) return (t) => t
  const [x1, y1, x2, y2] = m.slice(1).map(Number)
  const c = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
  return (t: number) => {
    let lo = 0
    let hi = 1
    let mid = t
    for (let i = 0; i < 24; i++) {
      mid = (lo + hi) / 2
      if (c(mid, x1, x2) < t) lo = mid
      else hi = mid
    }
    return c(mid, y1, y2)
  }
}

function step(now: number) {
  frame = 0
  const p = Math.min((now - startTime) / Math.max(props.duration, 1), 1)
  reveal = from + (to - from) * parseEasing(props.easing)(p)
  progress.value = reveal
  if (p < 1) frame = requestAnimationFrame(step)
}

// 重设目标时从当前进度续起，不排队也不重置，快速反复悬停只保留一条动画
function go(target: number) {
  to = target
  if (reduced || !root.value) {
    reveal = target
    progress.value = target
    return
  }
  from = reveal
  startTime = performance.now()
  if (!frame) frame = requestAnimationFrame(step)
}

// 触屏没有悬停，点一下切一次、再点回来；键盘 Enter/Space 的 click detail 为 0。
// 鼠标点击不动进度，进度归 pointerenter/leave 管，免得和悬停打架
let pointerType = ''
function onPointerDown(e: PointerEvent) {
  pointerType = e.pointerType
}
function onClick(e: MouseEvent) {
  if (pointerType === 'touch' || e.detail === 0) go(to === 1 ? 0 : 1)
}
function onPointerEnter(e: PointerEvent) {
  if (e.pointerType !== 'touch') go(1)
}
function onPointerLeave(e: PointerEvent) {
  if (e.pointerType !== 'touch') go(0)
}

onMounted(() => {
  const el = root.value!
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // 宽度跟着外层走，高度按第一张图 viewBox 的比例，两张才能严丝合缝叠住
  ro = new ResizeObserver(() => {
    const vb = el.querySelector('svg')?.getAttribute('viewBox')?.split(/[\\s,]+/).map(Number)
    if (!vb || vb.length < 4 || !vb[2] || !vb[3]) return
    const next = { w: el.clientWidth, h: Math.round((el.clientWidth * vb[3]) / vb[2]) }
    // 回写高度会再触发一次观察，数值没变就不写，免得陷入 ResizeObserver 循环；
    // 写要挪到下一帧，同一帧里改观察对象的尺寸会被浏览器报 loop 警告
    if (frameSize.value && frameSize.value.w === next.w && frameSize.value.h === next.h) return
    cancelAnimationFrame(sizeFrame)
    sizeFrame = requestAnimationFrame(() => {
      frameSize.value = next
    })
  })
  ro.observe(el)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  cancelAnimationFrame(sizeFrame)
  ro?.disconnect()
  ro = null
})
<\/script>

<template>
  <!-- 根元素是 button：触屏和键盘都靠它切换，Enter/Space 走原生 click -->
  <button
    ref="root"
    type="button"
    class="fx-reveal"
    :style="frameStyle"
    @click="onClick"
    @pointerdown="onPointerDown"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
  >
    <!-- 进度写成 --edge 挂在栈上，第一张的遮罩和边界线读同一组变量，才会严丝合缝 -->
    <span
      class="fx-reveal__stack"
      :class="{ 'fx-reveal__stack--ready': !!frameSize }"
      :style="{ '--edge': edge, '--deg': \`\${angle}deg\`, '--soft': '4%', '--ln': \`\${shownLine}px\` }"
    >
      <span class="fx-reveal__bottom"><slot name="bottom" /></span>
      <span class="fx-reveal__top"><slot name="top" /></span>
    </span>
  </button>
</template>

<style scoped>
.fx-reveal {
  position: relative;
  display: block;
  width: 100%;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.fx-reveal:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-reveal__stack {
  position: absolute;
  inset: 0;
  /* 没量出第一张图的比例前不显示，避免两张错位闪一下 */
  visibility: hidden;
}
.fx-reveal__stack--ready {
  visibility: visible;
}
.fx-reveal__top,
.fx-reveal__bottom {
  position: absolute;
  inset: 0;
}
.fx-reveal__top :deep(svg),
.fx-reveal__bottom :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
.fx-reveal__top {
  /* 边界两侧各 4% 柔和过渡，边界扫过的区域第一张变透明；--edge 每帧由 JS 写，边界始终跟进度同步 */
  --p: calc(var(--edge) * 100%);
  mask-image: linear-gradient(var(--deg), #00000000 calc(var(--p) - var(--soft)), #000 calc(var(--p) + var(--soft)));
}
.fx-reveal__bottom::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    var(--deg),
    transparent calc(var(--edge) * 100% - var(--soft)),
    var(--fx-line, #d9dce1) calc(var(--edge) * 100% - calc(var(--ln) / 2)),
    var(--fx-line, #d9dce1) calc(var(--edge) * 100% + calc(var(--ln) / 2)),
    transparent calc(var(--edge) * 100% + var(--soft))
  );
  /* 边界在图片外时线不可见；ln 为 0 时两个硬停重合，本来就画不出东西 */
  opacity: clamp(0, calc(min(var(--edge), 1.1 - var(--edge)) * 40), 1);
}
@media (prefers-reduced-motion: reduce) {
  /* 进度由 JS 直接写成 0 或 1，两张瞬间切换，边界线不出现 */
  .fx-reveal__bottom::after {
    display: none;
  }
}
</style>
`;export{e as default};