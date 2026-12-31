var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 抽屉打开后的最大高度，支持 vh、px、%；容器不够高时自动收缩 */
    height?: string | number
    /** 向下拖拽超过该比例后释放即关闭，范围 0.1 到 0.8 */
    closeThreshold?: number
    /** 拖拽跟手阻尼，1 为完全跟手，越小越沉 */
    dragResistance?: number
    /** 打开滑入时长（毫秒），遮罩淡入、关闭、回弹按该值比例换算 */
    duration?: number
  }>(),
  { height: '42vh', closeThreshold: 0.25, dragResistance: 0.6, duration: 320 },
)

const panel = ref<HTMLElement>()
const scrim = ref<HTMLElement>()
const body = ref<HTMLElement>()
const open = ref(false)
const closing = ref(false)
const dragging = ref(false)
const back = ref(false)

// 180/240/260ms 是 duration=320 时的取值，其余时长按同一比例换算
const sheetStyle = computed(() => ({
  '--fx-sheet-h': typeof props.height === 'number' ? \`\${props.height}px\` : String(props.height),
  '--fx-sheet-dur-open': \`\${props.duration}ms\`,
  '--fx-sheet-dur-scrim': \`\${Math.round(props.duration * 0.5625)}ms\`,
  '--fx-sheet-dur-close': \`\${Math.round(props.duration * 0.75)}ms\`,
  '--fx-sheet-dur-back': \`\${Math.round(props.duration * 0.8125)}ms\`,
}))

let frame = 0
let pendingY = 0
let startY = 0
let lastY = 0
let lastT = 0
let velocity = 0
let panelH = 0
let moved = false

function openSheet() {
  open.value = true
  closing.value = false
  back.value = false
}
function closeSheet() {
  if (!open.value) return
  open.value = false
  closing.value = true
  back.value = false
}

function onDown(e: PointerEvent) {
  // 内容没滚到顶时把手区让位给内容滚动，避免误触关闭
  if (!open.value || closing.value || (body.value?.scrollTop ?? 0) > 0) return
  dragging.value = true
  moved = false
  pendingY = 0
  velocity = 0
  startY = lastY = e.clientY
  lastT = e.timeStamp
  panelH = panel.value?.offsetHeight ?? 0
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!dragging.value) return
  const dt = e.timeStamp - lastT
  // 甩动判定用原始手速（px/ms），不掺阻尼，否则 dragResistance 会改变判定手感
  if (dt > 0) velocity = (e.clientY - lastY) / dt
  lastY = e.clientY
  lastT = e.timeStamp
  pendingY = Math.max(0, (e.clientY - startY) * props.dragResistance)
  if (pendingY > 2) moved = true
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    if (!panel.value || !scrim.value) return
    panel.value.style.transform = \`translateY(\${pendingY}px)\`
    scrim.value.style.opacity = String(0.45 * (1 - Math.min(1, pendingY / (panelH || 1))))
  })
}

function onUp() {
  if (!dragging.value) return
  dragging.value = false
  if (panel.value) panel.value.style.transform = ''
  if (scrim.value) scrim.value.style.opacity = ''
  const far = pendingY > panelH * Math.min(0.8, Math.max(0.1, props.closeThreshold))
  if (far || velocity > 0.35) closeSheet()
  else back.value = true
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) closeSheet()
}

onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  cancelAnimationFrame(frame)
})

defineExpose({ open: openSheet, close: closeSheet })
<\/script>

<template>
  <div
    class="fx-sheet"
    :class="{ 'is-open': open && !closing, 'is-closing': closing, 'is-drag': dragging, 'is-back': back }"
    :style="sheetStyle"
  >
    <div ref="scrim" class="fx-sheet__scrim" @click="closeSheet" />
    <section ref="panel" class="fx-sheet__panel" role="dialog" aria-label="抽屉">
      <button
        type="button"
        class="fx-sheet__handle"
        aria-label="关闭抽屉"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @click="!moved && closeSheet()"
      >
        <span class="fx-sheet__grip" aria-hidden="true" />
      </button>
      <div ref="body" class="fx-sheet__body"><slot /></div>
    </section>
  </div>
</template>

<style scoped>
.fx-sheet {
  position: relative;
  height: 100%;
  overflow: hidden;
  /* 根铺满容器但不能挡住外面的内容，只让遮罩和面板可点 */
  pointer-events: none;
}
.fx-sheet__scrim {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 1);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--fx-sheet-dur-close, 240ms) linear;
}
.fx-sheet.is-open .fx-sheet__scrim {
  opacity: 0.45;
  pointer-events: auto;
  transition-duration: var(--fx-sheet-dur-scrim, 180ms);
}
.fx-sheet.is-closing .fx-sheet__scrim {
  opacity: 0;
}
.fx-sheet.is-drag .fx-sheet__scrim {
  transition: none;
}
.fx-sheet__panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: min(var(--fx-sheet-h, 42vh), calc(100% - 40px));
  display: flex;
  flex-direction: column;
  background: var(--fx-surface, #fff);
  border-top: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px 16px 0 0;
  box-shadow: 0 -16px 40px rgb(0 0 0 / 0.16);
  transform: translateY(100%);
  pointer-events: auto;
}
.fx-sheet.is-open .fx-sheet__panel {
  transform: translateY(0);
  transition: transform var(--fx-sheet-dur-open, 320ms) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-sheet.is-open.is-back .fx-sheet__panel {
  transition: transform var(--fx-sheet-dur-back, 260ms) cubic-bezier(0.2, 1.15, 0.3, 1);
}
.fx-sheet.is-closing .fx-sheet__panel {
  transform: translateY(100%);
  transition: transform var(--fx-sheet-dur-close, 240ms) cubic-bezier(0.4, 0, 0.2, 1);
}
.fx-sheet.is-drag .fx-sheet__panel {
  transition: none;
}
.fx-sheet.is-drag {
  /* 拖拽期间禁选文本，配合把手 touch-action 防滚动穿透 */
  user-select: none;
}
.fx-sheet__handle {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0;
  border: 0;
  background: none;
  cursor: grab;
  touch-action: none;
}
.fx-sheet__grip {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: var(--fx-line, #d9dce1);
}
.fx-sheet__handle:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
}
.fx-sheet__body {
  flex: 1;
  overflow-y: auto;
  padding: 4px 20px 20px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-sheet__panel,
  .fx-sheet__scrim {
    transition: none;
  }
}
</style>
`;export{e as default};