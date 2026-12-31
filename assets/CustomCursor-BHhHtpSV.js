var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 默认光标圆内显示的文字 */
    defaultText?: string
    /** 碰到可点元素时显示的文字 */
    actionText?: string
    /** 光标跟随指针的插值强度，0.05 更延迟，0.4 更跟手 */
    follow?: number
    /** 光标碰到可点元素时的变形时长，单位毫秒 */
    morphDuration?: number
    /** 可点元素判定范围外扩像素，让光标提前变形 */
    hitPadding?: number
  }>(),
  { defaultText: '查看', actionText: '放大', follow: 0.18, morphDuration: 220, hitPadding: 6 },
)

const root = ref<HTMLDivElement>()
const cursor = ref<HTMLDivElement>()
const dot = ref<HTMLDivElement>()

const shown = ref(false)
const active = ref(false)
const label = computed(() => (active.value ? props.actionText : props.defaultText))
// 44px 圆内宽约 38px，字多先缩字号，保持单行不撑破圆
const fontSize = computed(() => Math.min(13, Math.floor(38 / Math.max(1, label.value.length))))

let reduced = false
let raf = 0
let tx = 0, ty = 0, cx = 0, cy = 0

// fixed 不一定相对视口：外层有 transform 或 contain 时相对那一层，量出原点再减掉
let ax = 0, ay = 0
function place() {
  const el = cursor.value
  if (!el) return
  const r = el.getBoundingClientRect()
  ax = cx - (r.left - ax)
  ay = cy - (r.top - ay)
  el.style.transform = \`translate3d(\${ax}px, \${ay}px, 0)\`
}

// 各阶段时长不同（入场 180 / 变形 morphDuration / 回落 180 / 离开 160），由 JS 在状态切换瞬间写 CSS
function setTransition(ms: number, ease: string) {
  if (!dot.value) return
  dot.value.style.transitionDuration = \`\${reduced ? 0 : ms}ms\`
  dot.value.style.transitionTimingFunction = ease
}

function tick() {
  const dx = tx - cx, dy = ty - cy
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
    // 到位后停掉循环，静止时光标停在最后位置，不空转也不回中心
    cx = tx; cy = ty; place(); raf = 0
    return
  }
  cx += dx * props.follow
  cy += dy * props.follow
  place()
  raf = requestAnimationFrame(tick)
}

function findAction(e: PointerEvent) {
  if (!root.value) return false
  const p = props.hitPadding
  let hit = false
  // querySelectorAll 按文档顺序，嵌套时内层在后：后写覆盖先写即取最近的有效元素，内层禁用则留在外层
  for (const el of root.value.querySelectorAll<HTMLElement>('[data-cursor-action]')) {
    if (el.matches(':disabled,[aria-disabled="true"]')) continue
    const r = el.getBoundingClientRect()
    if (e.clientX >= r.left - p && e.clientX <= r.right + p && e.clientY >= r.top - p && e.clientY <= r.bottom + p) hit = true
  }
  return hit
}

function onEnter(e: PointerEvent) {
  // 触摸设备没有悬停指针，不启用自定义光标
  if (e.pointerType === 'touch') return
  tx = cx = e.clientX
  ty = cy = e.clientY
  place()
  shown.value = true
  setTransition(180, 'ease-out')
}

function onMove(e: PointerEvent) {
  if (!shown.value || e.pointerType === 'touch') return
  tx = e.clientX
  ty = e.clientY
  const next = findAction(e)
  if (next !== active.value) {
    // 掠过多个元素时直接切状态：CSS 过渡从当前值往新值走，不先回默认也不排队
    active.value = next
    setTransition(next ? props.morphDuration : 180, next ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'ease-out')
  }
  if (reduced) {
    // 减弱动态时取消跟随延迟，光标直接落在指针上
    cx = tx; cy = ty; place()
    return
  }
  if (!raf) raf = requestAnimationFrame(tick)
}

function onLeave() {
  shown.value = false
  active.value = false
  setTransition(160, 'ease-out')
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-cursor"
    :class="{ 'fx-cursor--on': shown }"
    @pointerenter="onEnter"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <slot />
    <!-- fixed 定位：父容器 overflow hidden 也裁不到光标 -->
    <div ref="cursor" class="fx-cursor__pos" aria-hidden="true">
      <div
        ref="dot"
        class="fx-cursor__dot"
        :class="{ 'fx-cursor__dot--in': shown, 'fx-cursor__dot--active': active }"
      >
        <span :key="label" class="fx-cursor__text" :style="{ fontSize: \`\${fontSize}px\` }">{{ label }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-cursor {
  position: relative;
}
/* 自定义光标出现时隐藏区域内的原生光标，后代按钮的 cursor:pointer 也一并盖掉 */
.fx-cursor--on,
.fx-cursor--on :deep(*) {
  cursor: none;
}
.fx-cursor__pos {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 30;
  pointer-events: none;
}
.fx-cursor__dot {
  position: absolute;
  left: 0;
  top: 0;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  transform: translate(-50%, -50%);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: color-mix(in srgb, var(--fx-surface, #fff) 70%, transparent);
  color: var(--fx-ink, #16181d);
  white-space: nowrap;
  opacity: 0;
  transition-property: width, height, opacity, border-radius, border-color, background-color;
}
.fx-cursor__dot--in {
  width: 44px;
  height: 44px;
  opacity: 1;
}
.fx-cursor__dot--active {
  width: 72px;
  height: 72px;
  border-radius: 22px;
  border-color: var(--fx-accent, #e5482d);
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 22%, var(--fx-surface, #fff));
}
/* 文字切换时轻微放大进场，key 变化触发重建；keyframes 名带前缀防撞 */
.fx-cursor__text {
  animation: fx-cursor-pop 150ms ease-out;
}
@keyframes fx-cursor-pop {
  from { transform: scale(0.85); }
  to { transform: scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .fx-cursor__dot {
    transition: none;
  }
  .fx-cursor__text {
    animation: none;
  }
}
</style>
`;export{e as default};