var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 列允许的最小宽度，单位 px */
    minWidth?: number
    /** 列允许的最大宽度，单位 px */
    maxWidth?: number
    /** 拖拽吸附步长，单位 px；为 0 时不吸附 */
    snapStep?: number
    /** 键盘左右方向键每次调整的列宽，单位 px */
    keyboardStep?: number
    /** 双击边界时恢复的列宽，单位 px */
    defaultWidth?: number
    /** 表头文字，第一列的右边界可拖拽 */
    columns?: string[]
    /** 数据行，每行三段文字，依次对应各列 */
    rows?: string[][]
  }>(),
  {
    minWidth: 64,
    maxWidth: 480,
    snapStep: 0,
    keyboardStep: 8,
    defaultWidth: 160,
    columns: () => ['名称', '大小', '修改时间'],
    rows: () => [
      ['巡检记录汇总.docx', '2.4 MB', '11月8日'], ['现场设备台账.xlsx', '18.6 MB', '11月12日'],
      ['年度结算明细.pdf', '860 KB', '12月1日'], ['运维交接说明.md', '1.2 MB', '12月19日'],
    ],
  },
)

// 右邻两列固定宽度，合计等于 defaultWidth，表格总宽恒定且中心落在第一列边界上
const COL2 = 70
const COL3 = 90
const w1 = ref(props.defaultWidth)
const total = computed(() => props.defaultWidth + COL2 + COL3)
const w2 = computed(() => total.value - w1.value - COL3)
// 右邻列也不能低于 minWidth，否则窄容器下会挤爆布局
const maxEff = computed(() => Math.max(props.minWidth, Math.min(props.maxWidth, total.value - props.minWidth - COL3)))
const dragging = ref(false)
const atLimit = computed(() => dragging.value && (w1.value <= props.minWidth || w1.value >= maxEff.value))
const tween = ref(false)
const flashing = ref(false)
const pulsing = ref(false)
let startX = 0, baseW = 0, pendingX = 0, raf = 0, mq: MediaQueryList | undefined
type Timer = ReturnType<typeof setTimeout> | undefined
let armT: Timer, pulseT: Timer, flashT: Timer, tweenT: Timer
onMounted(() => (mq = window.matchMedia('(prefers-reduced-motion: reduce)')))
onBeforeUnmount(() => { cancelAnimationFrame(raf); [armT, pulseT, flashT, tweenT].forEach(clearTimeout) })

const clamp = (v: number) => Math.min(maxEff.value, Math.max(props.minWidth, v))

function onPointerDown(e: PointerEvent) {
  tween.value = false
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  startX = pendingX = e.clientX
  baseW = w1.value
  if (e.pointerType === 'touch') {
    // 触摸先长按 150ms 才进入拖拽，短按留给浏览；进入点按最新指针位置重新锚定，起点才不会跳
    clearTimeout(armT)
    armT = setTimeout(() => {
      startX = pendingX
      dragging.value = true
    }, 150)
  } else {
    dragging.value = true
  }
}

function onPointerMove(e: PointerEvent) {
  pendingX = e.clientX
  if (!dragging.value || raf) return
  // 列宽跟随指针是高频事件，用 rAF 合并成每帧一次
  raf = requestAnimationFrame(() => {
    raf = 0
    let v = clamp(baseW + pendingX - startX)
    if (props.snapStep > 0) {
      const s = clamp(Math.round(v / props.snapStep) * props.snapStep)
      if (s !== w1.value) {
        pulsing.value = true
        clearTimeout(pulseT)
        pulseT = setTimeout(() => (pulsing.value = false), 80)
      }
      v = s
    }
    w1.value = v
  })
}

function onDblclick() {
  const target = clamp(props.defaultWidth)
  // 已经接近默认宽度时没什么可恢复的，动画反而像抖动
  if (Math.abs(target - w1.value) < 4) return
  if (mq?.matches) return (w1.value = target)
  tween.value = true
  w1.value = target
  clearTimeout(tweenT)
  tweenT = setTimeout(() => (tween.value = false), 260)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault()
  w1.value = clamp(w1.value + (e.key === 'ArrowRight' ? props.keyboardStep : -props.keyboardStep))
  if (mq?.matches) return
  flashing.value = true
  clearTimeout(flashT)
  flashT = setTimeout(() => (flashing.value = false), 120)
}
<\/script>

<template>
  <div class="fx-tcr" :class="{ 'fx-tcr--tween': tween }" :style="{ width: total + 'px' }">
    <div v-for="(row, i) in [columns, ...rows]" :key="i" class="fx-tcr__row" :class="{ 'fx-tcr__row--head': i === 0 }">
      <span class="fx-tcr__cell" :style="{ width: w1 + 'px' }">{{ row[0] }}</span>
      <span class="fx-tcr__cell fx-tcr__cell--side" :style="{ width: w2 + 'px' }">{{ row[1] }}</span>
      <span class="fx-tcr__cell fx-tcr__cell--side" :style="{ width: COL3 + 'px' }">{{ row[2] }}</span>
    </div>
    <button type="button" class="fx-tcr__resizer" :class="{ 'is-dragging': dragging }"
      :style="{ left: w1 - 4 + 'px' }" :aria-label="\`调整「\${columns[0] ?? ''}」列宽：拖动边界或按方向键，双击恢复默认\`"
      @pointerdown="onPointerDown" @pointermove="onPointerMove"
      @pointerup="dragging = false" @pointercancel="dragging = false"
      @dblclick="onDblclick" @keydown="onKeydown">
      <span class="fx-tcr__line" aria-hidden="true"
        :class="{ 'is-drag': dragging, 'is-flash': flashing, 'is-pulse': pulsing, 'is-limit': atLimit }"></span>
    </button>
  </div>
</template>

<style scoped>
.fx-tcr {
  position: relative;
  box-sizing: border-box;
  font-size: 13px;
  line-height: 1.4;
  color: var(--fx-ink, #16181d);
}
.fx-tcr *,
.fx-tcr *::before,
.fx-tcr *::after {
  box-sizing: border-box;
}
.fx-tcr__row {
  display: flex;
}
.fx-tcr__row--head {
  border-bottom: 1px solid var(--fx-line, #d9dce1);
}
.fx-tcr__cell {
  padding: 6px 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fx-tcr__row--head .fx-tcr__cell {
  padding: 8px 6px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 72%, transparent);
}
.fx-tcr__cell--side {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
  font-variant-numeric: tabular-nums;
}
.fx-tcr__resizer {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: col-resize;
  touch-action: none;
}
/* 常态的 1px 分隔线画在热区自己身上，变色和短竖线才能共用同一条 */
.fx-tcr__resizer::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 1px;
  margin-left: -0.5px;
  background: var(--fx-line, #d9dce1);
  transition: background-color 120ms ease-out;
}
.fx-tcr__resizer::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 2px;
  height: 16px;
  margin: -8px 0 0 -1px;
  background: var(--fx-accent, #e5482d);
  opacity: 0;
  transition: opacity 120ms ease-out;
}
.fx-tcr__resizer:hover::before,
.fx-tcr__resizer:focus-visible::before {
  background: var(--fx-accent, #e5482d);
}
.fx-tcr__resizer:hover::after,
.fx-tcr__resizer:focus-visible::after {
  opacity: 1;
}
.fx-tcr__resizer.is-dragging::after {
  opacity: 0;
}
.fx-tcr__resizer:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-tcr__line {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 2px;
  margin-left: -1px;
  background: var(--fx-accent, #e5482d);
  transform-origin: top;
  transform: scaleY(0);
  opacity: 0;
  transition: transform 160ms ease-in, opacity 160ms ease-in;
}
.fx-tcr__line.is-drag {
  transform: scaleY(1);
  opacity: 1;
  transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 120ms ease-out;
}
.fx-tcr__line.is-flash {
  transform: scaleY(1);
  opacity: 0.9;
  transition: transform 120ms ease-out, opacity 120ms ease-out;
}
.fx-tcr__line.is-limit {
  opacity: 0.45;
}
.fx-tcr__line.is-pulse {
  box-shadow: 0 0 0 1px var(--fx-accent, #e5482d);
}
/* 只有双击恢复走过渡；拖拽期间不设过渡，列宽才不会滞后抖动 */
.fx-tcr--tween .fx-tcr__cell,
.fx-tcr--tween .fx-tcr__resizer {
  transition: width 240ms cubic-bezier(0.2, 0.8, 0.2, 1), left 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-tcr__resizer::before,
  .fx-tcr__resizer::after,
  .fx-tcr__line,
  .fx-tcr--tween .fx-tcr__cell,
  .fx-tcr--tween .fx-tcr__resizer {
    transition: none;
  }
}
</style>
`;export{e as default};