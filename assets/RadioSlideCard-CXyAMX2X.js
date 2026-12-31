var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

type Rect = { cx: number; cy: number; w: number; h: number }

const props = withDefaults(
  defineProps<{
    /** 单选卡片选项，包含值、标题和可选说明 */
    options?: { value: string; label: string; note?: string }[]
    /** 当前选中值 */
    modelValue?: string | number
    /** 选中框从旧卡片移动到新卡片的时长（毫秒） */
    slideDuration?: number
    /** 选中框经过卡片间隙时横向拉伸倍数 */
    gapStretch?: number
    /** 选中框到达新卡片后轻微放大的比例 */
    settleScale?: number
  }>(),
  { options: () => [], modelValue: '', slideDuration: 420, gapStretch: 1.24, settleScale: 1.04 },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const root = ref<HTMLDivElement>()
const frame = ref<HTMLDivElement>()
let cur: Rect | null = null
let raf = 0
let ro: ResizeObserver | null = null

// 规格要求的 cubic-bezier(0.22,0.72,0.18,1)：JS 逐帧驱动位移和尺寸，先自己解出贝塞尔
function makeEase(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const at = (t: number, a: number, b: number, c: number) => ((a * t + b) * t + c) * t
  return (x: number) => {
    let t = Math.min(1, Math.max(0, x))
    for (let i = 0; i < 5; i++) {
      const d = (3 * ax * t + 2 * bx) * t + cx
      if (Math.abs(d) < 1e-6) break
      t -= (at(t, ax, bx, cx) - x) / d
    }
    return at(Math.min(1, Math.max(0, t)), ay, by, cy)
  }
}
const ease = makeEase(0.22, 0.72, 0.18, 1)

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function rectOf(i: number): Rect | null {
  const host = root.value
  const el = host?.querySelectorAll('.fx-rsc__card')[i]
  if (!host || !el) return null
  const b = host.getBoundingClientRect(), r = el.getBoundingClientRect()
  return { cx: r.left - b.left + r.width / 2, cy: r.top - b.top + r.height / 2, w: r.width, h: r.height }
}

function paint(r: Rect, opacity = 1) {
  const el = frame.value
  if (!el) return
  // 位移走 transform；宽高只能用 width/height，否则 2px 描边会被 scale 拉粗
  el.style.opacity = String(opacity)
  el.style.width = \`\${r.w}px\`
  el.style.height = \`\${r.h}px\`
  el.style.transform = \`translate(\${r.cx - r.w / 2}px, \${r.cy - r.h / 2}px)\`
}

const indexOf = (v: string | number) => props.options.findIndex((o) => o.value === v)
const stop = () => { cancelAnimationFrame(raf); raf = 0 }

function animate(to: Rect, from: Rect | null, pulse = false) {
  stop()
  const src = from ?? to
  if (reduced()) {
    cur = to
    paint(to)
    return
  }
  const t0 = performance.now(), dur = props.slideDuration
  const horiz = Math.abs(to.cx - src.cx) >= Math.abs(to.cy - src.cy)
  const step = (now: number) => {
    const k = ease(Math.min(1, (now - t0) / dur))
    let w = src.w + (to.w - src.w) * k
    let h = src.h + (to.h - src.h) * k
    if (pulse) {
      // 点已选卡片：原地呼吸一下，不做间隙拉伸
      w *= 1 + (props.settleScale - 1) * Math.sin(Math.PI * k)
      h *= 1 + (props.settleScale - 1) * Math.sin(Math.PI * k)
    } else {
      // 行程正中（过卡片间隙）拉伸最大，sin 曲线两头自然收
      const stretch = 1 + (props.gapStretch - 1) * Math.sin(Math.PI * k)
      if (horiz) w *= stretch
      else h *= stretch
      const s = 1 + (props.settleScale - 1) * Math.sin(Math.PI * Math.max(0, (k - 0.72) / 0.28))
      w *= s
      h *= s
    }
    cur = { cx: src.cx + (to.cx - src.cx) * k, cy: src.cy + (to.cy - src.cy) * k, w, h }
    paint(cur)
    if (now - t0 < dur) raf = requestAnimationFrame(step)
    else {
      cur = to
      paint(to)
    }
  }
  raf = requestAnimationFrame(step)
}

function appear(to: Rect) {
  stop()
  if (reduced()) {
    cur = to
    paint(to)
    return
  }
  const t0 = performance.now(), dur = props.slideDuration
  const step = (now: number) => {
    const k = ease(Math.min(1, (now - t0) / dur)), s = 0.8 + 0.2 * k
    cur = { cx: to.cx, cy: to.cy, w: to.w * s, h: to.h * s }
    paint(cur, k)
    if (now - t0 < dur) raf = requestAnimationFrame(step)
    else {
      cur = to
      paint(to)
    }
  }
  raf = requestAnimationFrame(step)
}

function sync(animated: boolean) {
  const to = rectOf(indexOf(props.modelValue))
  if (!to) {
    stop()
    cur = null
    if (frame.value) frame.value.style.opacity = '0'
    return
  }
  if (!animated || reduced()) {
    stop()
    cur = to
    paint(to)
  } else if (!cur) appear(to)
  else animate(to, cur)
}

function onPick(i: number) {
  const opt = props.options[i]
  if (!opt) return
  if (opt.value === props.modelValue) {
    const to = rectOf(i)
    if (to) animate(to, cur, true)
    return
  }
  emit('update:modelValue', opt.value)
}

watch(() => props.modelValue, () => sync(true))
watch(() => props.options, () => sync(false))

onMounted(() => {
  sync(false)
  ro = new ResizeObserver(() => {
    // 容器变宽变高时框要立刻贴回卡片，不能留着旧位置错位
    const to = rectOf(indexOf(props.modelValue))
    if (to) {
      stop()
      cur = to
      paint(to)
    }
  })
  ro.observe(root.value!)
})

onBeforeUnmount(() => {
  stop()
  ro?.disconnect()
  ro = null
})
<\/script>

<template>
  <div ref="root" class="fx-rsc" role="radiogroup">
    <div ref="frame" class="fx-rsc__frame" aria-hidden="true"></div>
    <button
      v-for="(opt, i) in options"
      :key="opt.value"
      type="button"
      role="radio"
      :aria-checked="opt.value === modelValue"
      class="fx-rsc__card"
      @click="onPick(i)"
    >
      <span class="fx-rsc__label">{{ opt.label }}</span>
      <span v-if="opt.note" class="fx-rsc__note">{{ opt.note }}</span>
    </button>
  </div>
</template>

<style scoped>
.fx-rsc {
  position: relative;
  display: flex;
  gap: 10px;
  width: min(100%, 440px);
}
.fx-rsc__frame {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 1;
  border: 2px solid var(--fx-accent, #e5482d);
  border-radius: 12px;
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 10%, transparent);
  pointer-events: none;
  opacity: 0;
  will-change: transform;
}
.fx-rsc__card {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 14px 8px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
  transition: border-color 0.2s ease;
}
.fx-rsc__card:hover {
  border-color: color-mix(in srgb, var(--fx-ink, #16181d) 40%, var(--fx-line, #d9dce1));
}
.fx-rsc__card:active {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
}
.fx-rsc__card:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-rsc__label {
  font-size: 15px;
  font-weight: 600;
}
.fx-rsc__note {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .fx-rsc__card {
    transition: none;
  }
}
</style>
`;export{e as default};