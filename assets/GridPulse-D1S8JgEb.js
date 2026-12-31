var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 网格单元格边长，单位 px */
    cellSize?: number
    /** 单个格子从亮起到完全暗下的总时长，单位 ms */
    pulseDuration?: number
    /** 强调色方块在格子内的最高不透明度 */
    peakAlpha?: number
    /** 网格线条不透明度 */
    lineAlpha?: number
  }>(),
  { cellSize: 48, pulseDuration: 900, peakAlpha: 0.72, lineAlpha: 0.18 },
)

interface Pulse {
  id: number
  col: number
  row: number
  timer: number
}

const root = ref<HTMLDivElement>()
const pulses = ref<Pulse[]>([])
let lastX = 0
let lastY = 0
let hasLast = false
let nextId = 1
let pending: Array<{ col: number; row: number }> = []
let raf = 0
let reduced: MediaQueryList | undefined
let ro: ResizeObserver | undefined

const rootStyle = computed(() => ({
  '--gp-cell': \`\${props.cellSize}px\`,
  '--gp-peak': \`\${props.peakAlpha}\`,
  '--gp-dur': \`\${props.pulseDuration}ms\`,
  '--gp-line': \`\${props.lineAlpha}\`,
}))

function removePulse(p: Pulse) {
  clearTimeout(p.timer)
  const i = pulses.value.indexOf(p)
  if (i >= 0) pulses.value.splice(i, 1)
}

function addPulse(col: number, row: number) {
  // 同一格子再次经过：移除旧方块重新计时，不叠加多层
  const old = pulses.value.find((p) => p.col === col && p.row === row)
  if (old) removePulse(old)
  // 活跃方块上限 32，超出时最旧的立即移除
  if (pulses.value.length >= 32) removePulse(pulses.value[0]!)
  const p: Pulse = { id: nextId++, col, row, timer: 0 }
  p.timer = window.setTimeout(() => removePulse(p), props.pulseDuration + 40)
  pulses.value.push(p)
}

function flush() {
  raf = 0
  const batch = pending
  pending = []
  for (const c of batch) addPulse(c.col, c.row)
}

function enqueue(col: number, row: number) {
  pending.push({ col, row })
  if (!raf) raf = requestAnimationFrame(flush)
}

function cellAt(x: number, y: number) {
  return { col: Math.floor(x / props.cellSize), row: Math.floor(y / props.cellSize) }
}

function onMove(e: PointerEvent) {
  if (e.pointerType === 'touch' || reduced?.matches) return
  const el = root.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const x = e.clientX - r.left
  const y = e.clientY - r.top
  const cur = cellAt(x, y)
  if (hasLast) {
    // 快速移动会跳过中间格子：沿连线按半格步长补采样，保证轨迹不断裂
    const dist = Math.hypot(x - lastX, y - lastY)
    const steps = Math.min(64, Math.ceil(dist / (props.cellSize / 2)))
    for (let i = 1; i <= steps; i++) {
      const c = cellAt(lastX + ((x - lastX) * i) / steps, lastY + ((y - lastY) * i) / steps)
      if (c.col !== cur.col || c.row !== cur.row) enqueue(c.col, c.row)
    }
  }
  enqueue(cur.col, cur.row)
  lastX = x
  lastY = y
  hasLast = true
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const el = root.value!
  // resize 后网格坐标不变（格子锚在左上角），只有越界的方块无法重绘，立即清除
  ro = new ResizeObserver((entries) => {
    const box = entries[0]!.contentRect
    for (const p of [...pulses.value]) {
      if (p.col * props.cellSize > box.width || p.row * props.cellSize > box.height) removePulse(p)
    }
  })
  ro.observe(el)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  ro?.disconnect()
  for (const p of [...pulses.value]) removePulse(p)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-gp"
    :style="rootStyle"
    @pointermove="onMove"
    @pointerleave="hasLast = false"
  >
    <span
      v-for="p in pulses"
      :key="p.id"
      class="fx-gp__cell"
      aria-hidden="true"
      :style="{ left: \`\${p.col * cellSize + cellSize / 2}px\`, top: \`\${p.row * cellSize + cellSize / 2}px\` }"
    ></span>
  </div>
</template>

<style scoped>
.fx-gp {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: var(--fx-surface, #fff);
  background-image:
    linear-gradient(
      to right,
      color-mix(in srgb, var(--fx-line, #d9dce1) calc(var(--gp-line, 0.18) * 100%), transparent) 1px,
      transparent 1px
    ),
    linear-gradient(
      to bottom,
      color-mix(in srgb, var(--fx-line, #d9dce1) calc(var(--gp-line, 0.18) * 100%), transparent) 1px,
      transparent 1px
    );
  background-size: var(--gp-cell, 48px) var(--gp-cell, 48px);
}
.fx-gp__cell {
  position: absolute;
  width: max(8px, calc(var(--gp-cell, 48px) * 0.62));
  height: max(8px, calc(var(--gp-cell, 48px) * 0.62));
  background: var(--fx-accent, #e5482d);
  transform: translate(-50%, -50%) scale(0.72);
  animation: fx-gp-bloom var(--gp-dur, 900ms) both;
  pointer-events: none;
}
@keyframes fx-gp-bloom {
  0% {
    transform: translate(-50%, -50%) scale(0.72);
    opacity: 0;
    animation-timing-function: cubic-bezier(0.16, 0.84, 0.44, 1);
  }
  18% {
    transform: translate(-50%, -50%) scale(1.04);
    opacity: var(--gp-peak, 0.72);
    animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  }
  100% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-gp__cell {
    animation: none;
    opacity: 0;
  }
}
</style>
`;export{e as default};