var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 右侧操作区总宽度，单位 px */
    actionsWidth?: number
    /** 拖拽距离达到操作区宽度的这个比例后，松手自动展开 */
    openThreshold?: number
    /** 超过展开距离后继续拖动的橡皮筋阻尼，0 到 1 */
    resistance?: number
    /** 松手后吸附展开或回弹关闭的动画时长，单位 ms */
    snapDuration?: number
    /** 禁用行或加载中的行：不响应拖拽 */
    disabled?: boolean
    /** 点过操作按钮后，行自动回弹关闭 */
    closeAfterAction?: boolean
  }>(),
  { actionsWidth: 160, openThreshold: 0.45, resistance: 0.25, snapDuration: 240, disabled: false, closeAfterAction: true },
)

// 全局只允许一行打开；模块级变量比 window 监听干净，卸载时自己摘掉
let opened: null | (() => void) = null

const root = ref<HTMLDivElement>()
const open = ref(false)
const dragging = ref(false)
const closing = ref(false)
const reduce = ref(false)

let width = 160 // 当前实际可用的操作区宽度（窄屏下会被行宽限制）
let offset = 0 // 行内容已向左移动的距离
let startX = 0
let startY = 0
let baseOffset = 0
let sampleX = 0
let sampleT = 0
let velocity = 0
let confirmed = false
let active = false
let justDragged = false
let frame = 0
let observer: ResizeObserver | null = null

function paint() {
  const el = root.value
  if (!el) return
  el.style.setProperty('--fx-swipe-off', \`\${-offset}px\`)
  el.style.setProperty('--fx-swipe-p', String(width ? Math.min(Math.max(offset / width, 0), 1) : 0))
}

function apply(raw: number) {
  let v = raw
  if (reduce.value) {
    v = Math.min(Math.max(v, 0), width) // 减弱动态：不做橡皮筋，顶在边界
  } else {
    if (v > width) v = width + (v - width) * props.resistance
    else if (v < 0) v = v * props.resistance
    v = Math.min(Math.max(v, -width * 0.3), width * 1.3) // 橡皮筋也不能无限拖出列表
  }
  offset = v
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(paint) // 指针移动高频，逐帧合并写入
}

function closeSelf() {
  snap(0)
}

function snap(v: number) {
  dragging.value = false
  closing.value = v <= 0
  open.value = v > 0
  offset = v
  cancelAnimationFrame(frame)
  paint()
  opened = v > 0 ? closeSelf : opened === closeSelf ? null : opened
}

function onDown(e: PointerEvent) {
  if (props.disabled || e.button !== 0) return
  active = true
  confirmed = false
  velocity = 0
  startX = sampleX = e.clientX
  startY = e.clientY
  baseOffset = offset
  sampleT = e.timeStamp
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!active) return
  const dx = e.clientX - startX
  const dy = e.clientY - startY
  if (!confirmed) {
    // 先走 8px 才认定是拖拽，否则留给普通点击和纵向滚动
    if (Math.abs(dx) < 8) return
    if (Math.abs(dy) > Math.abs(dx)) {
      active = false
      return
    }
    confirmed = true
    dragging.value = true
    if (opened && opened !== closeSelf) opened()
  }
  const dt = e.timeStamp - sampleT
  if (dt > 0) {
    velocity = (e.clientX - sampleX) / dt
    sampleX = e.clientX
    sampleT = e.timeStamp
  }
  apply(baseOffset - dx)
}

function onUp() {
  if (!active) return
  active = false
  if (!confirmed) return
  justDragged = true
  // 距离够，或左右甩得够快，都按方向吸附
  snap(velocity < -0.35 ? width : velocity > 0.35 ? 0 : offset >= width * props.openThreshold ? width : 0)
}

function onKey(e: KeyboardEvent) {
  if (props.disabled) return
  if (e.key === 'ArrowLeft') snap(width)
  else if (e.key === 'ArrowRight' || e.key === 'Escape') snap(0)
  else if (e.key === 'Enter' || e.key === ' ') snap(open.value ? 0 : width)
  else return
  e.preventDefault()
}

function onRowClick(e: MouseEvent) {
  if (justDragged) {
    justDragged = false
    return
  }
  // 打开状态下点行内容：只关操作区，不冒泡成列表行点击
  if (open.value) {
    e.stopPropagation()
    snap(0)
  }
}

function onActionsClick() {
  if (props.closeAfterAction) snap(0)
}

onMounted(() => {
  reduce.value = matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = root.value
  if (!el) return
  const measure = () => {
    const box = el.querySelector('.fx-swipe__actions') as HTMLElement | null
    if (box) width = box.clientWidth
  }
  measure()
  observer = new ResizeObserver(() => {
    measure() // 宽度变了重算吸附位置
    if (open.value) offset = width
    apply(offset)
  })
  observer.observe(el)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  observer = null
  if (opened === closeSelf) opened = null
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-swipe"
    :class="{ 'fx-swipe--drag': dragging, 'fx-swipe--rev': closing, 'fx-swipe--off': disabled }"
    :style="{ '--fx-swipe-w': \`\${actionsWidth}px\`, '--fx-swipe-snap': \`\${reduce ? 0 : snapDuration}ms\` }"
  >
    <div class="fx-swipe__actions" @click="onActionsClick">
      <slot name="actions" />
    </div>
    <div class="fx-swipe__row" tabindex="0" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @keydown="onKey" @click="onRowClick">
      <slot />
    </div>
  </div>
</template>

<style scoped>
/* 注册后 --fx-swipe-p 才能被 transition，按钮逐个进入就靠它 */
@property --fx-swipe-p {
  syntax: '<number>';
  inherits: true;
  initial-value: 0;
}
.fx-swipe {
  position: relative;
}
.fx-swipe__actions {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(var(--fx-swipe-w, 160px), 100%);
  display: flex;
  overflow: hidden; /* 关闭时按钮藏在进行右缘外侧，不外溢 */
}
.fx-swipe__actions :slotted(*) {
  flex: 1;
  opacity: var(--fx-swipe-p, 0);
  transform: translateX(calc((1 - var(--fx-swipe-p, 0)) * 100%)) scale(calc(0.92 + var(--fx-swipe-p, 0) * 0.08));
  /* scale 一并在组件里过渡，点按钮时的轻微回弹也走这条 */
  transition-property: --fx-swipe-p, scale;
  transition-duration: var(--fx-swipe-snap, 240ms), 120ms;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1), ease-out;
}
/* 打开时逐个进入，后续按钮依次延迟 40ms */
.fx-swipe__actions :slotted(:nth-child(2)) { transition-delay: 40ms; }
.fx-swipe__actions :slotted(:nth-child(3)) { transition-delay: 80ms; }
/* 关闭时按相反顺序收回 */
.fx-swipe--rev .fx-swipe__actions :slotted(:nth-child(1)) { transition-delay: 80ms; }
.fx-swipe--rev .fx-swipe__actions :slotted(:nth-child(2)) { transition-delay: 40ms; }
.fx-swipe__row {
  position: relative;
  background: var(--fx-surface, #fff);
  user-select: none; /* 按住横拖时别把文字选中了 */
  touch-action: pan-y; /* 纵向留给页面滚动，横向归组件 */
  transform: translateX(var(--fx-swipe-off, 0px));
  transition: transform var(--fx-swipe-snap, 240ms) cubic-bezier(0.22, 1, 0.36, 1);
  cursor: grab;
}
.fx-swipe--drag .fx-swipe__row {
  cursor: grabbing;
  transition: none; /* 拖着的时候必须贴着指针，不能有缓冲 */
}
.fx-swipe--drag .fx-swipe__actions :slotted(*) {
  transition: none;
}
.fx-swipe--off .fx-swipe__row {
  cursor: default;
}
.fx-swipe__row:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-swipe__row,
  .fx-swipe__actions :slotted(*) {
    transition: none;
  }
}
</style>
`;export{e as default};