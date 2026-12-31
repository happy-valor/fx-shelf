var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 按钮从右侧滑入的起始距离，单位 px */
    revealDistance?: number
    /** 单个按钮滑入或滑出的时长，单位 ms */
    duration?: number
    /** 多个按钮依次滑出的间隔，单位 ms */
    stagger?: number
    /** 悬停时行内容向左让位的距离，单位 px */
    contentShift?: number
  }>(),
  { revealDistance: 96, duration: 220, stagger: 40, contentShift: 12 },
)

const rowEl = ref<HTMLDivElement>()
const actionsEl = ref<HTMLDivElement>()
const hovered = ref(false)
const focused = ref(false)
const tapped = ref(false)
// 行宽装不下「按钮 + 滑入距离」时改原地淡入，按钮不会滑出可视区
const flat = ref(false)
const open = computed(() => hovered.value || focused.value || tapped.value)

const vars = computed(() => ({
  '--hrr-dist': \`\${props.revealDistance}px\`,
  '--hrr-shift': \`\${props.contentShift}px\`,
  '--hrr-dur': \`\${props.duration}ms\`,
}))

let prefersReduce = false
let ro: ResizeObserver | null = null

function actionButtons(): HTMLElement[] {
  return actionsEl.value ? (Array.from(actionsEl.value.children) as HTMLElement[]) : []
}

// 进入时最右的先出、退出时最左的先收；按钮个数只有渲染后才知道，只能用 JS 排
function applyDelays() {
  const list = actionButtons()
  list.forEach((el, i) => {
    const step = open.value ? list.length - 1 - i : i
    el.style.transitionDelay = \`\${prefersReduce ? 0 : step * props.stagger}ms\`
  })
}

function measure() {
  const row = rowEl.value
  const actions = actionsEl.value
  if (!row || !actions) return
  flat.value = row.clientWidth < actions.offsetWidth + props.revealDistance
}

function onPointerEnter(e: PointerEvent) {
  // 触屏按下也会补发 pointerenter，展开交给点按逻辑，不然离开前收不回
  if (e.pointerType !== 'touch') hovered.value = true
}
function onPointerLeave() {
  hovered.value = false
}
function onFocusIn() {
  focused.value = true
}
function onFocusOut(e: FocusEvent) {
  // 焦点在行内按钮之间挪不算离开
  if (rowEl.value?.contains(e.relatedTarget as Node)) return
  focused.value = false
}
// 触屏没有悬停：点行展开，再点行或点行外收回
function onRowClick() {
  tapped.value = !tapped.value
}
function onDocClick(e: MouseEvent) {
  if (!rowEl.value?.contains(e.target as Node)) tapped.value = false
}

watch(open, applyDelays)
watch(
  () => [props.stagger, props.revealDistance],
  () => {
    measure()
    applyDelays()
  },
)

onMounted(() => {
  prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  measure()
  applyDelays()
  ro = new ResizeObserver(measure)
  if (rowEl.value) ro.observe(rowEl.value)
  document.addEventListener('click', onDocClick)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  document.removeEventListener('click', onDocClick)
})
<\/script>

<template>
  <div class="fx-hrr" :style="vars">
    <div
      ref="rowEl"
      class="fx-hrr__row"
      :class="{ 'is-open': open, 'is-flat': flat }"
      tabindex="0"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @focusin="onFocusIn"
      @focusout="onFocusOut"
      @click="onRowClick"
    >
      <div class="fx-hrr__content"><slot /></div>
      <div ref="actionsEl" class="fx-hrr__actions"><slot name="actions" /></div>
    </div>
  </div>
</template>

<style scoped>
.fx-hrr {
  display: block;
  max-width: 100%;
}
.fx-hrr__row {
  display: flex;
  align-items: center;
  gap: 12px;
  /* 裁切滑到行右边缘外的按钮 */
  overflow: hidden;
  padding: 14px 16px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--fx-ink, #16181d) 10%, transparent);
  cursor: pointer;
  outline: none;
}
.fx-hrr__row:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-hrr__content {
  flex: 1;
  min-width: 0;
  transition-property: transform;
  transition-duration: var(--hrr-dur, 220ms);
  transition-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fx-hrr__actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
.fx-hrr__actions :slotted(button) {
  padding: 6px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
  opacity: 0;
  transform: translateX(var(--hrr-dist, 96px));
  transition-property: opacity, transform;
  transition-duration: var(--hrr-dur, 220ms);
  transition-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
}
/* 悬停按钮只换色不动位置，位置是效果本体的领地 */
.fx-hrr__actions :slotted(button:hover) {
  border-color: var(--fx-accent, #e5482d);
  color: var(--fx-accent, #e5482d);
}
.fx-hrr__actions :slotted(button:focus-visible) {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
  border-color: var(--fx-accent, #e5482d);
  color: var(--fx-accent, #e5482d);
}
.fx-hrr__actions :slotted(button:disabled) {
  cursor: not-allowed;
}
.is-open .fx-hrr__content {
  transform: translateX(calc(var(--hrr-shift, 12px) * -1));
}
.is-open .fx-hrr__actions :slotted(button) {
  opacity: 1;
  transform: translateX(0);
}
.is-open .fx-hrr__actions :slotted(button:disabled) {
  /* 禁用按钮照样滑出，只是淡一档 */
  opacity: 0.45;
}
.is-flat .fx-hrr__actions :slotted(button) {
  transform: none;
}
@media (prefers-reduced-motion: reduce) {
  .fx-hrr__content,
  .is-open .fx-hrr__content {
    transform: none;
    transition: none;
  }
  /* 取消位移和 stagger，只留透明度切换 */
  .fx-hrr__actions :slotted(button) {
    transform: none;
    transition: opacity 120ms linear !important;
  }
}
</style>
`;export{e as default};