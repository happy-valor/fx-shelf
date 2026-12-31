var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 放大倍数，1 表示不放大，小于 1 按 1 处理 */
    zoom?: number
    /** 圆形镜片直径，单位 px，容器不够大时自动收缩 */
    lensSize?: number
    /** 镜片外原图遮罩透明度，0 到 0.5 */
    outsideDim?: number
    /** 镜片中心距容器边缘的最小距离，单位 px */
    edgeInset?: number
  }>(),
  { zoom: 2.5, lensSize: 160, outsideDim: 0.12, edgeInset: 8 },
)

const root = ref<HTMLDivElement>()
const active = ref(false)

let mq: MediaQueryList | null = null
let frame = 0
let boxW = 0
let boxH = 0
let d = 0
// tx/ty 是指针落点，cx/cy 是镜片当前中心，每帧按 90ms 线性靠拢，避免镜片粘在指针上
let tx = 0
let ty = 0
let cx = 0
let cy = 0
let last = 0

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
})

function measure() {
  const el = root.value
  if (!el) return
  const r = el.getBoundingClientRect()
  boxW = r.width
  boxH = r.height
  const inset = Math.max(0, props.edgeInset)
  d = Math.max(0, Math.min(props.lensSize, boxW - inset * 2, boxH - inset * 2))
}

function paint() {
  const el = root.value
  if (!el || d <= 0) return
  const zoom = Math.max(1, props.zoom)
  const half = d / 2
  const inset = Math.max(0, props.edgeInset)
  // 镜片中心被 edgeInset 夹住，放大中心仍跟着指针，所以贴边处照样能放大
  const lx = Math.min(Math.max(cx, half + inset), boxW - half - inset)
  const ly = Math.min(Math.max(cy, half + inset), boxH - half - inset)
  el.style.setProperty('--w', \`\${boxW}px\`)
  el.style.setProperty('--h', \`\${boxH}px\`)
  el.style.setProperty('--d', \`\${d}px\`)
  el.style.setProperty('--lens-x', \`\${lx - half}px\`)
  el.style.setProperty('--lens-y', \`\${ly - half}px\`)
  el.style.setProperty('--zoom', \`\${zoom}\`)
  // 放大内容反向平移，使指针落点始终压在镜片正中
  el.style.setProperty('--shift-x', \`\${half - zoom * tx}px\`)
  el.style.setProperty('--shift-y', \`\${half - zoom * ty}px\`)
}

function follow(now: number) {
  frame = 0
  const dt = Math.min(64, now - last)
  last = now
  const k = mq?.matches ? 1 : Math.min(1, dt / 90)
  cx += (tx - cx) * k
  cy += (ty - cy) * k
  paint()
  // 追平后要清掉 frame，否则后续 onMove 会误以为还有帧在排，镜片停在原地不动
  if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) frame = requestAnimationFrame(follow)
}

function track(e: PointerEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  tx = e.clientX - r.left
  ty = e.clientY - r.top
}

function onEnter(e: PointerEvent) {
  measure()
  track(e)
  cx = tx
  cy = ty
  paint()
  active.value = true
}

function onMove(e: PointerEvent) {
  if (!active.value || d <= 0) return
  track(e)
  if (frame) return // 已排帧，多个指针事件合并成一次位移
  last = performance.now()
  frame = requestAnimationFrame(follow)
}

function onLeave() {
  active.value = false
  if (frame) cancelAnimationFrame(frame) // 快速移出时立即淡出，不等插值追完
  frame = 0
}

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-mag"
    :class="{ 'fx-mag--on': active }"
    @pointerenter="onEnter"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <div class="fx-mag__base"><slot /></div>
    <div class="fx-mag__dim" :style="{ opacity: active ? Math.min(0.5, Math.max(0, outsideDim)) : 0 }"></div>
    <div class="fx-mag__lens" aria-hidden="true">
      <div class="fx-mag__glass">
        <div class="fx-mag__shift">
          <div class="fx-mag__content"><slot /></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-mag {
  position: relative;
  overflow: hidden;
  max-width: 100%;
}
.fx-mag__base {
  position: relative;
}
.fx-mag__dim {
  position: absolute;
  inset: 0;
  background: var(--fx-ink, #16181d);
  opacity: 0;
  transition: opacity 0.18s ease-in;
}
.fx-mag__lens {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(var(--lens-x, -999px), var(--lens-y, -999px));
  pointer-events: none;
}
.fx-mag__glass {
  width: var(--d, 0px);
  height: var(--d, 0px);
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px color-mix(in srgb, var(--fx-ink, #16181d) 18%, transparent);
  opacity: 0;
  transform: scale(0.85);
  transition: transform 0.18s ease-in, opacity 0.18s ease-in;
}
.fx-mag__shift {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--w, 100%);
  height: var(--h, 100%);
  transform: translate(var(--shift-x, 0), var(--shift-y, 0));
}
.fx-mag__content {
  width: 100%;
  height: 100%;
  transform: scale(var(--zoom, 1));
  transform-origin: 0 0;
  transition: transform 0.18s ease-in;
}
.fx-mag--on .fx-mag__dim {
  transition-timing-function: ease-out;
}
.fx-mag--on .fx-mag__glass {
  opacity: 1;
  transform: scale(1);
  transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-mag--on .fx-mag__content {
  transition-timing-function: ease-out;
}
@media (prefers-reduced-motion: reduce) {
  .fx-mag__dim,
  .fx-mag__glass,
  .fx-mag__content {
    transition: none;
  }
  .fx-mag__glass {
    transform: none;
  }
}
</style>
`;export{e as default};