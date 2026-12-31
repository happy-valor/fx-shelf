var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 竖条数量，建议 1 到 12 */
    bars?: number
    /** 一次完整起伏周期的毫秒数 */
    duration?: number
    /** 竖条最高高度的像素值 */
    height?: number
    /** 最低高度占最高高度的比例 */
    minScale?: number
    /** 竖条之间的间距像素 */
    gap?: number
  }>(),
  { bars: 5, duration: 1200, height: 24, minScale: 0.25, gap: 4 },
)

const safeBars = computed(() => Math.max(1, Math.round(props.bars)))
// 低于 300ms 起伏看起来就是闪烁；比例越界会算出负高度或倒挂，都收回来
const safeDuration = computed(() => Math.max(props.duration, 300))
const safeMin = computed(() => Math.min(Math.max(props.minScale, 0), 1))
// 条宽随高度走，容器不够宽时靠 flex 收缩，min-width 兜住 2px 不重叠
const barWidth = computed(() => Math.max(2, Math.round(props.height / 3)))

const root = ref<HTMLSpanElement>()
const stopped = ref(false)
// 条已经缩到 2px 还装不下时，把间距压成 0 再让容器自身去容纳
const tight = ref(false)

let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let frame = 0

function barEls() {
  return [...(root.value?.querySelectorAll<HTMLElement>('.fx-bar-loader__bar') ?? [])]
}

// 停下时先把正在动画里的 scaleY 落成内联值（避免移除动画的瞬间跳回最低），
// 下一帧再改回 minScale，让 CSS transition 把它平滑收回去
function onHide() {
  if (stopped.value || !root.value) return
  for (const el of barEls()) {
    el.style.setProperty('--fx-bl-s', getComputedStyle(el).getPropertyValue('--fx-bl-s'))
  }
  stopped.value = true
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    for (const el of barEls()) el.style.setProperty('--fx-bl-s', String(safeMin.value))
  })
}

function onShow() {
  if (!stopped.value) return
  stopped.value = false
  for (const el of barEls()) el.style.removeProperty('--fx-bl-s')
}

onMounted(() => {
  const el = root.value
  if (!el) return
  io = new IntersectionObserver((entries) => {
    for (const e of entries) (e.isIntersecting ? onShow : onHide)()
  })
  io.observe(el)
  ro = new ResizeObserver(() => {
    tight.value = el.scrollWidth > el.clientWidth + 1
  })
  ro.observe(el)
})

onBeforeUnmount(() => {
  io?.disconnect()
  ro?.disconnect()
  cancelAnimationFrame(frame)
})
<\/script>

<template>
  <span
    ref="root"
    class="fx-bar-loader"
    :class="{ 'is-stopped': stopped }"
    role="status"
    aria-label="正在加载"
    :style="{
      height: \`\${height}px\`,
      gap: \`\${tight ? 0 : gap}px\`,
      '--fx-bl-min': safeMin,
      '--fx-bl-h': \`\${height}px\`,
      '--fx-bl-w': \`\${barWidth}px\`,
    }"
  >
    <span
      v-for="i in safeBars"
      :key="i"
      class="fx-bar-loader__bar"
      aria-hidden="true"
      :style="{
        '--fx-bl-rest': safeMin + (1 - safeMin) * (0.5 + 0.5 * Math.sin(i * 2.2)),
        animationDuration: \`\${safeDuration}ms\`,
        // 负延迟让每根条从周期中段起跑，形成从左到右的连续波浪；bars 为 1 时自然是 0
        animationDelay: \`\${(-(i - 1) * safeDuration) / safeBars}ms\`,
      }"
    />
  </span>
</template>

<style scoped>
/* 注册后才能被 keyframes / transition 按数值插值，条的高度全靠它驱动 */
@property --fx-bl-s {
  syntax: '<number>';
  inherits: true;
  initial-value: 1;
}
.fx-bar-loader {
  display: inline-flex;
  align-items: stretch;
  max-width: 100%;
  transition: opacity 240ms ease;
}
.fx-bar-loader.is-stopped {
  opacity: 0;
}
.fx-bar-loader__bar {
  position: relative;
  flex: 0 1 var(--fx-bl-w, 8px);
  min-width: 2px;
  height: var(--fx-bl-h, 24px);
  border-radius: 2px;
  /* 浅底槽：整列都是线条色，竖条在它上面起伏 */
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 45%, transparent);
  --fx-bl-s: var(--fx-bl-min, 0.25);
  transition: --fx-bl-s 240ms cubic-bezier(0.45, 0, 0.55, 1);
  animation-name: fx-bl-rise;
  animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
  animation-iteration-count: infinite;
}
.fx-bar-loader__bar::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--fx-accent, #e5482d);
  transform-origin: bottom;
  transform: scaleY(var(--fx-bl-s));
}
.fx-bar-loader.is-stopped .fx-bar-loader__bar {
  animation: none;
}
@keyframes fx-bl-rise {
  0%,
  100% {
    --fx-bl-s: var(--fx-bl-min, 0.25);
  }
  50% {
    --fx-bl-s: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-bar-loader__bar {
    animation: none;
    transition: none;
    /* 静态高低错落的条，代替起伏 */
    --fx-bl-s: var(--fx-bl-rest, 0.6);
  }
}
</style>
`;export{e as default};