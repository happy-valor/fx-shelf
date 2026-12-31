var e=`<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 拖拽方向，x 为横向拖离，y 为纵向拖离 */
    axis?: 'x' | 'y'
    /** 卡片可被拖离原位的最大距离，单位 px */
    maxDrag?: number
    /** 回弹弹簧刚度，越大回弹越快 */
    stiffness?: number
    /** 回弹阻尼，越小越会轻微过冲和摆动 */
    damping?: number
  }>(),
  { axis: 'y', maxDrag: 96, stiffness: 180, damping: 18 },
)

const root = ref<HTMLElement>()
const dragging = ref(false)

let off = 0, velocity = 0, dragId = -1, startPointer = 0, startOff = 0
let lastMoveTime = 0, lastMoveOff = 0, frame = 0, spring = 0, fromPointer = false

// 逐帧位移走 setProperty，避免每帧触发 Vue 重渲染
function paint() {
  const el = root.value
  if (!el) return
  el.style.setProperty('--off', \`\${off}px\`)
  el.style.setProperty('--dist', \`\${Math.abs(off)}px\`)
  el.style.setProperty('--lift', String(Math.min(Math.abs(off) / props.maxDrag, 1)))
}

function coord(e: PointerEvent) {
  return props.axis === 'y' ? e.clientY : e.clientX
}

// maxDrag 内直接跟随；超出后按 1/(1+超出/maxDrag) 压缩，封顶 1.25 倍
function clampOffset(target: number) {
  const max = props.maxDrag
  const d = Math.abs(target)
  if (d <= max) return target
  const over = d - max
  const capped = Math.min(max + over / (1 + over / max), max * 1.25)
  return target < 0 ? -capped : capped
}

function stopSpring() {
  if (!spring) return
  cancelAnimationFrame(spring)
  spring = 0
}

function startSpring(v0: number) {
  stopSpring()
  let x = off
  let v = v0
  let last = performance.now()
  const step = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.032)
    last = now
    // 子步长积分，stiffness 调大时也不会数值发散
    const n = Math.max(1, Math.ceil(dt / 0.008))
    for (let i = 0; i < n; i++) {
      const h = dt / n
      v += (-props.stiffness * x - props.damping * v) * h
      x += v * h
    }
    off = x
    paint()
    if (Math.abs(x) < 0.3 && Math.abs(v) < 5) {
      off = 0
      paint()
      spring = 0
      return
    }
    spring = requestAnimationFrame(step)
  }
  spring = requestAnimationFrame(step)
}

function release(v0: number) {
  // 位移很小时不过冲；减弱动态时直接吸附回原位
  if (Math.abs(off) < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    off = 0
    paint()
    return
  }
  startSpring(v0)
}

function onDown(e: PointerEvent) {
  if (dragging.value) return // 多指同时按下只认第一根
  dragging.value = true
  fromPointer = true
  dragId = e.pointerId
  stopSpring() // 回弹中再按住：取消弹簧，从当前位置继续跟手
  cancelAnimationFrame(frame)
  root.value?.setPointerCapture(e.pointerId)
  startPointer = coord(e)
  startOff = off
  lastMoveTime = 0
}

function onMove(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== dragId) return
  const next = clampOffset(startOff + (coord(e) - startPointer))
  const now = performance.now()
  if (lastMoveTime && now > lastMoveTime) velocity = (next - lastMoveOff) / ((now - lastMoveTime) / 1000)
  lastMoveTime = now
  lastMoveOff = next
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    off = next
    paint()
  })
}

function onUp(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== dragId) return
  dragging.value = false
  dragId = -1
  release(velocity)
}

function onKey(e: KeyboardEvent) {
  const keys = props.axis === 'y' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
  const i = keys.indexOf(e.key)
  if (i < 0) return
  e.preventDefault()
  stopSpring()
  off = clampOffset(off + (i === 0 ? -16 : 16))
  paint()
}

// Enter/空格在把手按钮上触发 click，等价于「松手回弹」；指针拖开产生的 click 要忽略
function onClick() {
  if (fromPointer) {
    fromPointer = false
    return
  }
  release(0)
}

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  stopSpring()
})
<\/script>

<template>
  <div ref="root" class="fx-sdh" :class="[\`fx-sdh--\${axis}\`, { 'is-drag': dragging }]"
    @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
    <div class="fx-sdh__ghost" aria-hidden="true"></div>
    <div class="fx-sdh__line" aria-hidden="true"></div>
    <div class="fx-sdh__card">
      <button type="button" class="fx-sdh__handle" aria-label="拖拽卡片，方向键移动，回车弹回"
        @keydown="onKey" @click="onClick">
        <span class="fx-sdh__pill" aria-hidden="true"><i v-for="n in 3" :key="n"></i></span>
      </button>
      <div class="fx-sdh__body"><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.fx-sdh {
  position: relative;
  width: 220px;
  height: 96px;
  max-width: 100%;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.is-drag { cursor: grabbing; }
.fx-sdh__ghost,
.fx-sdh__card { position: absolute; inset: 0; border-radius: 12px; }
.fx-sdh__ghost { border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 18%, transparent); }
.fx-sdh__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: var(--fx-surface, #fff);
  border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent);
  /* 阴影深浅随位移变化，颜色只从文字色调出 */
  box-shadow: 0 calc(4px + var(--lift, 0) * 8px) calc(14px + var(--lift, 0) * 10px)
    color-mix(in srgb, var(--fx-ink, #16181d) calc(8% + var(--lift, 0) * 10%), transparent);
}
.fx-sdh--y .fx-sdh__card { transform: translateY(var(--off, 0px)); }
.fx-sdh--x .fx-sdh__card { transform: translateX(var(--off, 0px)); }
/* 连接线从原位边缘画到卡片边缘，长度等于位移，宽度随距离 1px→2px */
.fx-sdh__line { position: absolute; background: var(--fx-line, #d9dce1); opacity: calc(var(--lift, 0) * 0.55); }
.fx-sdh--y .fx-sdh__line {
  top: 100%;
  left: 110px;
  width: calc(1px + var(--lift, 0) * 1px);
  height: var(--dist, 0px);
  transform: translateX(-50%);
}
.fx-sdh--x .fx-sdh__line {
  top: 48px;
  left: 100%;
  width: var(--dist, 0px);
  height: calc(1px + var(--lift, 0) * 1px);
  transform: translateY(-50%);
}
.fx-sdh__handle {
  margin: 0;
  padding: 0;
  width: 72px;
  height: 30px;
  border: 0;
  background: transparent;
  display: grid;
  place-items: center;
}
.fx-sdh__handle:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
  border-radius: 999px;
}
.fx-sdh__pill {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 48px;
  height: 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 10%, var(--fx-surface, #fff));
}
.fx-sdh__pill i {
  width: 10px;
  height: 1px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent);
  transition: width 0.2s ease;
}
.is-drag .fx-sdh__pill i:nth-child(1),
.is-drag .fx-sdh__pill i:nth-child(3) { width: 5px; }
.fx-sdh__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 0 12px 8px;
  color: var(--fx-ink, #16181d);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}
@media (prefers-reduced-motion: reduce) {
  .fx-sdh__pill i { transition: none; }
}
</style>
`;export{e as default};