var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 最大倾斜角度，单位度；数值越大立体感越强，但文字可读性下降。 */
    maxTilt?: number
    /** 内容分层浮起距离，单位 px；控制标题、正文、强调线之间的前后距离。 */
    depth?: number
    /** 3D 透视距离，单位 px；越小倾斜越夸张，越大越平缓。 */
    perspective?: number
    /** 指针离开后卡片回平所需时间，单位 ms。 */
    resetDuration?: number
  }>(),
  { maxTilt: 10, depth: 24, perspective: 900, resetDuration: 420 },
)

const root = ref<HTMLDivElement>()
let frame = 0
// 指针位置先进变量，由 rAF 统一消费，避免 pointermove 高频触发重排
let pointerX = 0
let pointerY = 0
let curRx = 0
let curRy = 0
let reduced = false

function setPose(el: HTMLElement, rx: number, ry: number) {
  el.style.setProperty('--fx-tilt-rx', \`\${rx}deg\`)
  el.style.setProperty('--fx-tilt-ry', \`\${ry}deg\`)
  // 阴影朝倾斜的反方向挪，卡片才像被抬起来
  el.style.setProperty('--fx-tilt-sx', \`\${-ry * 0.8}px\`)
  el.style.setProperty('--fx-tilt-sy', \`\${rx * 0.8}px\`)
}

function tick() {
  const el = root.value
  if (!el) return
  // 每帧现取 rect：窗口缩放或卡片尺寸变化时不会算错中心
  const r = el.getBoundingClientRect()
  if (!r.width || !r.height) {
    frame = 0
    return
  }
  const nx = (pointerX - r.left) / r.width - 0.5
  const ny = (pointerY - r.top) / r.height - 0.5
  const trx = -ny * 2 * props.maxTilt
  const try_ = nx * 2 * props.maxTilt
  curRx += (trx - curRx) * 0.18
  curRy += (try_ - curRy) * 0.18
  setPose(el, curRx, curRy)
  frame = requestAnimationFrame(tick)
}

function onEnter(e: PointerEvent) {
  // 触屏没有持续悬停，不做跟随倾斜
  if (reduced || e.pointerType === 'touch') return
  const el = root.value
  if (!el) return
  pointerX = e.clientX
  pointerY = e.clientY
  el.classList.remove('fx-tilt--settling')
  el.classList.add('fx-tilt--active')
  if (!frame) frame = requestAnimationFrame(tick)
}

function onMove(e: PointerEvent) {
  if (reduced || e.pointerType === 'touch') return
  pointerX = e.clientX
  pointerY = e.clientY
}

function onLeave() {
  const el = root.value
  if (!el) return
  cancelAnimationFrame(frame)
  frame = 0
  curRx = 0
  curRy = 0
  // 回平交给 CSS 过渡：时长和缓动直接由 resetDuration 控制，不用再插值
  el.classList.add('fx-tilt--settling')
  el.classList.remove('fx-tilt--active')
  setPose(el, 0, 0)
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

onBeforeUnmount(() => cancelAnimationFrame(frame))
<\/script>

<template>
  <div
    ref="root"
    class="fx-tilt"
    :style="{
      perspective: \`\${perspective}px\`,
      '--fx-tilt-depth': \`\${depth}px\`,
      '--fx-tilt-reset': \`\${resetDuration}ms\`,
    }"
    @pointerenter="onEnter"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <div class="fx-tilt__card">
      <div class="fx-tilt__layer fx-tilt__title"><slot name="title" /></div>
      <div class="fx-tilt__layer fx-tilt__body"><slot /></div>
      <div class="fx-tilt__layer fx-tilt__accent" aria-hidden="true"></div>
    </div>
  </div>
</template>

<style scoped>
.fx-tilt {
  position: relative;
  max-width: 100%;
}
.fx-tilt--active {
  z-index: 2;
}
.fx-tilt__card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px 22px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  box-shadow: var(--fx-tilt-sx, 0px) var(--fx-tilt-sy, 0px) 24px rgb(0 0 0 / 0.18);
  transform: rotateX(var(--fx-tilt-rx, 0deg)) rotateY(var(--fx-tilt-ry, 0deg));
  transform-style: preserve-3d;
}
.fx-tilt--settling .fx-tilt__card {
  transition:
    transform var(--fx-tilt-reset, 420ms) cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow var(--fx-tilt-reset, 420ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-tilt__title {
  font-size: 20px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
.fx-tilt__body {
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-tilt__accent {
  width: 44px;
  height: 4px;
  border-radius: 2px;
  background: var(--fx-accent, #e5482d);
}
/* 三层按 depth 的不同比例沿 Z 轴分离，倾斜时才有前后浮起感 */
.fx-tilt__layer {
  transform: translateZ(0);
  transition: transform var(--fx-tilt-reset, 420ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-tilt--active .fx-tilt__title {
  transform: translateZ(var(--fx-tilt-depth, 24px));
}
.fx-tilt--active .fx-tilt__body {
  transform: translateZ(calc(var(--fx-tilt-depth, 24px) * 0.45));
}
.fx-tilt--active .fx-tilt__accent {
  transform: translateZ(calc(var(--fx-tilt-depth, 24px) * 0.7));
}
@media (prefers-reduced-motion: reduce) {
  .fx-tilt__card,
  .fx-tilt__layer {
    transition: none;
  }
}
</style>
`;export{e as default};