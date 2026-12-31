var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 光斑半径（px），决定照亮范围；卡片短边不够时自动限制为短边的 80% */
    radius?: number
    /** 柔光最大强度，0 到 1；无指针时中心保留它的 25% 作为淡光 */
    intensity?: number
    /** 光斑跟随指针的缓动时长（ms），越大拖尾越明显 */
    followDuration?: number
    /** 靠近指针的边框强调色不透明度，0 到 1 */
    borderStrength?: number
  }>(),
  { radius: 180, intensity: 0.32, followDuration: 120, borderStrength: 0.65 },
)

const root = ref<HTMLDivElement>()
const active = ref(false)
const moving = ref(false)
const shortSide = ref(0)
let frame = 0
let observer: ResizeObserver | undefined

// 光斑盖过短边 80% 时整卡亮度趋平，看不出「聚光」也压可读性
const effRadius = computed(() => {
  const r = Math.max(0, props.radius)
  return shortSide.value ? Math.min(r, shortSide.value * 0.8) : r
})

function setPos(clientX: number, clientY: number) {
  const el = root.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const x = \`\${clientX - r.left}px\`
  const y = \`\${clientY - r.top}px\`
  // 指针事件比帧率高，合并到下一帧只写一次坐标
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    if (!root.value) return
    root.value.style.setProperty('--fx-spot-x', x)
    root.value.style.setProperty('--fx-spot-y', y)
  })
}

function onEnter(e: PointerEvent) {
  active.value = true
  moving.value = false
  setPos(e.clientX, e.clientY)
}

function onMove(e: PointerEvent) {
  active.value = true
  moving.value = true
  setPos(e.clientX, e.clientY)
}

function onLeave() {
  active.value = false
  moving.value = false
  // 快速划走时可能还有排队的一帧，撤掉它；坐标写在行内，必须显式交还给中心
  cancelAnimationFrame(frame)
  const el = root.value
  if (el) {
    el.style.setProperty('--fx-spot-x', '50%')
    el.style.setProperty('--fx-spot-y', '50%')
  }
}

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const box = entry.borderBoxSize?.[0]
    shortSide.value = box
      ? Math.min(box.inlineSize, box.blockSize)
      : Math.min(entry.contentRect.width, entry.contentRect.height)
  })
  if (root.value) observer.observe(root.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-spot"
    :class="{ 'fx-spot--on': active && !moving, 'fx-spot--move': moving }"
    :style="{
      '--fx-spot-r': \`\${effRadius}px\`,
      '--fx-spot-int': intensity,
      '--fx-spot-bs': borderStrength,
      '--fx-spot-fd': \`\${followDuration}ms\`,
    }"
    tabindex="0"
    @pointerenter="onEnter"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <span class="fx-spot__glow" aria-hidden="true"></span>
    <span class="fx-spot__ring" aria-hidden="true"></span>
    <div class="fx-spot__body"><slot /></div>
  </div>
</template>

<style scoped>
/* 坐标与强度注册成可插值的属性，光斑的移动/淡入淡出全部交给 CSS transition */
@property --fx-spot-x {
  syntax: '<length-percentage>';
  inherits: true;
  initial-value: 50%;
}
@property --fx-spot-y {
  syntax: '<length-percentage>';
  inherits: true;
  initial-value: 50%;
}
@property --fx-spot-a {
  syntax: '<number>';
  inherits: true;
  initial-value: 0.25;
}
@property --fx-spot-b {
  syntax: '<number>';
  inherits: true;
  initial-value: 0;
}
.fx-spot {
  position: relative;
  max-width: 100%;
  padding: 20px 22px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  /* 离开：回中心、淡到 25%，260ms ease-in */
  transition:
    --fx-spot-x 260ms ease-in,
    --fx-spot-y 260ms ease-in,
    --fx-spot-a 260ms ease-in,
    --fx-spot-b 260ms ease-in;
}
/* 刚进入：从中心走到指针，180ms ease-out */
.fx-spot--on {
  --fx-spot-a: 1;
  --fx-spot-b: 1;
  transition:
    --fx-spot-x 180ms ease-out,
    --fx-spot-y 180ms ease-out,
    --fx-spot-a 180ms ease-out,
    --fx-spot-b 180ms ease-out;
}
/* 持续移动：跟随用 followDuration 的缓动，拖尾来自这段过渡 */
.fx-spot--move {
  --fx-spot-a: 1;
  --fx-spot-b: 1;
  transition:
    --fx-spot-x var(--fx-spot-fd, 120ms) cubic-bezier(0.22, 0.61, 0.36, 1),
    --fx-spot-y var(--fx-spot-fd, 120ms) cubic-bezier(0.22, 0.61, 0.36, 1),
    --fx-spot-a 180ms ease-out,
    --fx-spot-b 180ms ease-out;
}
.fx-spot:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-spot__glow,
.fx-spot__ring {
  position: absolute;
  border-radius: inherit;
  background: radial-gradient(
    circle var(--fx-spot-r, 180px) at var(--fx-spot-x, 50%) var(--fx-spot-y, 50%),
    var(--fx-accent, #e5482d) 0,
    transparent 70%
  );
  pointer-events: none;
}
.fx-spot__glow {
  inset: 0;
  opacity: calc(var(--fx-spot-int, 0.32) * var(--fx-spot-a, 0.25));
}
.fx-spot__ring {
  /* 外扩 1px 压住卡片自己的线条边框 */
  inset: -1px;
  padding: 1px;
  /* 遮罩只留 1px 边框环：整块渐变减去 content-box，环外（远端）保持原边框 */
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: calc(var(--fx-spot-bs, 0.65) * var(--fx-spot-b, 0));
}
.fx-spot__body {
  position: relative;
}
@media (prefers-reduced-motion: reduce) {
  .fx-spot,
  .fx-spot--on,
  .fx-spot--move {
    /* 取消跟随拖尾和回中过渡，光斑直接定位、离开直接淡回 */
    transition: none;
  }
}
</style>
`;export{e as default};