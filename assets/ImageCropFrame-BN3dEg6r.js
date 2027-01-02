var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    aspectRatio?: number | 'free' /** 裁剪框宽高比（宽÷高），'free' 表示四角可自由缩放 */
    minSize?: number /** 裁剪框最小边长，单位 px */
    snapStep?: number /** 松手后吸附网格的步长，单位 px，0 表示不吸附 */
    handleSize?: number /** 四角手柄尺寸，单位 px */
    maskOpacity?: number /** 裁剪框外遮罩的不透明度 */
  }>(),
  { aspectRatio: 1, minSize: 72, snapStep: 0, handleSize: 14, maskOpacity: 0.45 },
)

type Box = { x: number; y: number; w: number; h: number }
const CORNER: Record<string, string> = { nw: '左上', ne: '右上', sw: '左下', se: '右下' }
const CORNERS = ['nw', 'ne', 'sw', 'se']
const px = (n: number) => \`\${Math.round(n * 100) / 100}px\`
const lim = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))
// 尺寸先于位置钳制：固定比例下高度由宽度推出，不会出现负宽高；minSize 到了就停止缩小
function fit(v: Box) {
  const r = ratio.value, bw = box.value.w, bh = box.value.h, min = Math.min(props.minSize, bw, bh)
  if (r) {
    v.w = lim(v.w, Math.min(min * Math.max(r, 1), bw), Math.min(bw, bh * r))
    v.h = v.w / r
  } else {
    v.w = lim(v.w, min, bw)
    v.h = lim(v.h, min, bh)
  }
  v.x = lim(v.x, 0, bw - v.w)
  v.y = lim(v.y, 0, bh - v.h)
  return v
}

const root = ref<HTMLDivElement>()
const box = ref({ w: 0, h: 0 })
const f = ref<Box>({ x: 0, y: 0, w: 0, h: 0 })
const active = ref('')
const dur = ref(0) // 只在吸附/回弹时非 0，拖动期间必须为 0 才能贴着指针走
const bump = ref<string[]>([])
const ratio = computed(() => (typeof props.aspectRatio === 'number' && props.aspectRatio > 0 ? props.aspectRatio : 0))
// 框外上、下、左、右四块遮罩，随框实时重绘
const masks = computed(() => {
  const { x, y, w, h } = f.value, bw = box.value.w, bh = box.value.h
  return [
    { left: 0, top: 0, width: px(bw), height: px(y) },
    { left: 0, top: px(y + h), width: px(bw), height: px(bh - y - h) },
    { left: 0, top: px(y), width: px(x), height: px(h) },
    { left: px(x + w), top: px(y), width: px(bw - x - w), height: px(h) },
  ]
})

let reduce: MediaQueryList | null = null
let ro: ResizeObserver | null = null
let raf = 0
let bumpTimer: ReturnType<typeof setTimeout> | undefined
let durTimer: ReturnType<typeof setTimeout> | undefined
let start: Box = { x: 0, y: 0, w: 0, h: 0 }
let grab = { x: 0, y: 0 }
let last = { x: 0, y: 0 }

function setDur(ms: number) {
  clearTimeout(durTimer)
  dur.value = reduce?.matches ? 0 : ms // JS 驱动的过渡时长也要看系统的「减弱动态效果」
  if (dur.value) durTimer = setTimeout(() => (dur.value = 0), ms + 40)
}
function setBump(sides: string[]) {
  if (!sides.length) return
  bump.value = sides
  clearTimeout(bumpTimer)
  bumpTimer = setTimeout(() => (bump.value = []), 160)
}
function size() {
  const el = root.value
  return el ? { w: el.clientWidth, h: el.clientHeight } : { w: 0, h: 0 }
}
function initBox() {
  const { w, h } = size()
  if (!w || !h || f.value.w) return
  box.value = { w, h }
  const fw = Math.min(Math.min(w, h) * 0.6 * (ratio.value || 1), w)
  const v = fit({ x: 0, y: 0, w: fw, h: fw })
  f.value = { x: (w - v.w) / 2, y: (h - v.h) / 2, w: v.w, h: v.h }
}
function onDown(mode: string, e: PointerEvent) {
  if (!root.value || e.button > 0) return
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  const r = root.value.getBoundingClientRect()
  start = { ...f.value }
  active.value = mode
  last = { x: e.clientX, y: e.clientY }
  const mx = e.clientX - r.left, my = e.clientY - r.top
  // move 记住抓取点在框内的偏移；手柄记住对角（固定角）
  grab = mode === 'move' ? { x: mx - start.x, y: my - start.y } : { x: mode.includes('w') ? start.x + start.w : start.x, y: mode.includes('n') ? start.y + start.h : start.y }
}
function step() {
  if (!root.value) return
  const r = root.value.getBoundingClientRect()
  const mx = last.x - r.left, my = last.y - r.top, c = active.value, bw = box.value.w, bh = box.value.h
  const sides: string[] = []
  let v: Box
  if (c === 'move') {
    const x = mx - grab.x, y = my - grab.y
    v = { x, y, w: start.w, h: start.h }
    if (lim(x, 0, bw - start.w) !== x) sides.push(x < 0 ? 'l' : 'r')
    if (lim(y, 0, bh - start.h) !== y) sides.push(y < 0 ? 't' : 'b')
  } else {
    // 以固定角为原点算新框，对侧角保持不动
    const w = c.includes('w') ? grab.x - mx : mx - grab.x
    const h = c.includes('n') ? grab.y - my : my - grab.y
    v = { x: Math.min(grab.x, grab.x - w), y: Math.min(grab.y, grab.y - h), w, h }
    if (c.includes('w') && v.x < 0.5) sides.push('l')
    if (c.includes('e') && v.x + v.w > bw - 0.5) sides.push('r')
    if (c.includes('n') && v.y < 0.5) sides.push('t')
    if (c.includes('s') && v.y + v.h > bh - 0.5) sides.push('b')
  }
  f.value = fit(v)
  setBump(sides) // 顶到边界时贴边手柄向框内压一下
}
function onMove(e: PointerEvent) {
  if (!active.value) return
  last = { x: e.clientX, y: e.clientY }
  if (!raf) raf = requestAnimationFrame(() => (raf = 0, step())) // 高频指针事件合并到一帧
}
function onUp(e: PointerEvent) {
  if (!active.value) return
  last = { x: e.clientX, y: e.clientY }
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  step() // 补上最后一帧，别丢最后的位移
  active.value = '' // 手柄从强调色回到线条色
  const s = props.snapStep
  if (s <= 0) return
  const g = (v: number) => Math.round(v / s) * s
  setDur(180)
  f.value = fit({ x: g(f.value.x), y: g(f.value.y), w: g(f.value.w), h: g(f.value.h) }) // 吸附只对齐网格，比例和最小尺寸仍由 fit 兜底
}
function onKey(mode: string, e: KeyboardEvent) {
  const sx = e.key === 'ArrowRight' ? 8 : e.key === 'ArrowLeft' ? -8 : 0
  const sy = e.key === 'ArrowDown' ? 8 : e.key === 'ArrowUp' ? -8 : 0
  if (!sx && !sy) return
  e.preventDefault()
  const v: Box = { ...f.value }
  const br = v.x + v.w, bb = v.y + v.h, bw = box.value.w, bh = box.value.h
  if (mode === 'move') {
    v.x += sx
    v.y += sy
  } else {
    v.w += mode.includes('e') ? sx : mode.includes('w') ? -sx : 0
    v.h += mode.includes('s') ? sy : mode.includes('n') ? -sy : 0
  }
  const a = fit(v)
  if (mode !== 'move') {
    // 钳制尺寸后把固定角补回来，再整体限制进边界
    if (mode.includes('w')) a.x = br - a.w
    if (mode.includes('n')) a.y = bb - a.h
    a.x = lim(a.x, 0, bw - a.w)
    a.y = lim(a.y, 0, bh - a.h)
  }
  f.value = a
}

onMounted(() => {
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  initBox()
  ro = new ResizeObserver(() => {
    const { w, h } = size()
    const prev = box.value
    if (!w || !h) return
    if (!prev.w) return initBox()
    if (prev.w === w && prev.h === h) return
    box.value = { w, h }
    if (active.value) return
    // 按相对位置与相对尺寸保持，变化后超出边界就在 200ms 内回弹
    const rw = (f.value.w / prev.w) * w
    const v = fit({ x: (f.value.x / prev.w) * w, y: (f.value.y / prev.h) * h, w: rw, h: ratio.value ? rw / ratio.value : (f.value.h / prev.h) * h })
    if (v.x !== f.value.x || v.y !== f.value.y || v.w !== f.value.w || v.h !== f.value.h) setDur(200)
    f.value = v
  })
  if (root.value) ro.observe(root.value)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  cancelAnimationFrame(raf)
  clearTimeout(bumpTimer)
  clearTimeout(durTimer)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-crop"
    :class="{ 'fx-crop--bl': bump.includes('l'), 'fx-crop--br': bump.includes('r'), 'fx-crop--bt': bump.includes('t'), 'fx-crop--bb': bump.includes('b') }"
    :style="{ '--hs': px(handleSize), '--mo': String(maskOpacity), '--dur': \`\${dur}ms\` }"
  >
    <span class="fx-crop__art" aria-hidden="true" />
    <span v-for="(m, i) in masks" :key="i" class="fx-crop__mask" :style="m" aria-hidden="true" />
    <!-- 手柄的 pointermove/up 被 pointer capture 重定向后冒泡到这里，不必各自挂一遍 -->
    <div class="fx-crop__frame" :style="{ left: px(f.x), top: px(f.y), width: px(f.w), height: px(f.h) }" tabindex="0" aria-label="裁剪框，方向键移动，Tab 到四角手柄缩放" @pointerdown="onDown('move', $event)" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @keydown="onKey('move', $event)">
      <button v-for="c in CORNERS" :key="c" type="button" class="fx-crop__handle" :class="[\`fx-crop__handle--\${c}\`, { 'fx-crop__handle--on': active === c }]" :aria-label="\`\${CORNER[c]}手柄，方向键调整大小\`" @pointerdown.stop="onDown(c, $event)" @keydown.stop="onKey(c, $event)" />
    </div>
  </div>
</template>

<style scoped>
.fx-crop {
  position: relative;
  width: 100%;
  max-width: 100%;
  aspect-ratio: 3 / 2;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  user-select: none;
}
/* 纯 CSS 几何占位图：斜纹 + 圆盘 + 地平线，全部由线条色和底色构成 */
.fx-crop__art {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    repeating-linear-gradient(135deg, color-mix(in srgb, var(--fx-line, #d9dce1) 60%, transparent) 0 1px, transparent 1px 14px),
    radial-gradient(circle at 70% 30%, color-mix(in srgb, var(--fx-ink, #16181d) 10%, var(--fx-surface, #fff)) 0 14%, transparent 15%),
    linear-gradient(to top, color-mix(in srgb, var(--fx-line, #d9dce1) 75%, var(--fx-surface, #fff)) 0 30%, transparent 30%);
}
.fx-crop__mask { position: absolute; background: var(--fx-ink, #16181d); opacity: var(--mo); }
.fx-crop__mask, .fx-crop__frame { transition: left var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1), top var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1), width var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1), height var(--dur, 0ms) cubic-bezier(0.2, 0.8, 0.2, 1); }
.fx-crop__frame { position: absolute; box-sizing: border-box; border: 1px solid var(--fx-accent, #e5482d); cursor: move; touch-action: none; }
.fx-crop__frame:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-crop__handle { position: absolute; width: var(--hs); height: var(--hs); padding: 0; border: 2px solid var(--fx-line, #d9dce1); background: var(--fx-surface, #fff); transition: border-color 160ms ease-out, transform 120ms ease-out; }
.fx-crop__handle--on { border-color: var(--fx-accent, #e5482d); }
.fx-crop__handle--nw { top: calc(var(--hs) / -2); left: calc(var(--hs) / -2); cursor: nwse-resize; }
.fx-crop__handle--ne { top: calc(var(--hs) / -2); right: calc(var(--hs) / -2); cursor: nesw-resize; }
.fx-crop__handle--sw { bottom: calc(var(--hs) / -2); left: calc(var(--hs) / -2); cursor: nesw-resize; }
.fx-crop__handle--se { bottom: calc(var(--hs) / -2); right: calc(var(--hs) / -2); cursor: nwse-resize; }
.fx-crop__handle:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
/* 顶到图片区域边界时，贴边的手柄向框内压 2px，120ms 内弹回 */
.fx-crop--bl .fx-crop__handle--nw, .fx-crop--bl .fx-crop__handle--sw { transform: translateX(2px); }
.fx-crop--br .fx-crop__handle--ne, .fx-crop--br .fx-crop__handle--se { transform: translateX(-2px); }
.fx-crop--bt .fx-crop__handle--nw, .fx-crop--bt .fx-crop__handle--ne { transform: translateY(2px); }
.fx-crop--bb .fx-crop__handle--sw, .fx-crop--bb .fx-crop__handle--se { transform: translateY(-2px); }
@media (prefers-reduced-motion: reduce) {
  .fx-crop__mask, .fx-crop__frame, .fx-crop__handle { transition: none; }
}
</style>
`;export{e as default};