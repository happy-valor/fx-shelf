var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 悬浮按钮直径，单位 px；小于 44 时点击热区自动扩到 44 */
    diameter?: number
    /** 点击浮出时按钮边缘距画布边的距离，单位 px */
    dockGap?: number
    /** 按钮经过其他图标时触发让开的感应半径，单位 px */
    avoidRadius?: number
    /** 其他图标被让开的最大位移，单位 px */
    avoidOffset?: number
    /** 松手后吸附到画布边的动画时长，单位 ms */
    snapDuration?: number
  }>(),
  { diameter: 56, dockGap: 18, avoidRadius: 72, avoidOffset: 10, snapDuration: 420 },
)

// data-fx-target、aria-label 这类透传属性要落在按钮上，拖拽才抓得住；
// 宽高背景这类 class/style 要落在外层画布上，故按属性拆开绑
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))
const fabAttrs = computed(() => {
  const { class: _c, style: _s, ...rest } = attrs
  return rest
})

const root = ref<HTMLDivElement>()
const fab = ref<HTMLButtonElement>()

type Edge = 'left' | 'right' | 'top' | 'bottom'
let W = 0, H = 0, cx = 0, cy = 0, edge: Edge = 'right'
let docked = false, dragging = false, far = false, pid = -1
let downX = 0, downY = 0, frame = 0, settleTimer = 0
let mql: MediaQueryList, ro: ResizeObserver | null = null
let anchor = { l: 0, t: 0 }
let pending: PointerEvent | null = null
let samples: { t: number; x: number; y: number }[] = []
let dodgers: { el: HTMLElement; bx: number; by: number }[] = []

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
const hit = () => Math.max(props.diameter, 44)
// 浮出位置按「圆周边缘离边 dockGap」算，中心距离不够直径一半就会看着像还半藏着
const floatGap = () => props.diameter / 2 + props.dockGap

function place(ms: number, ease = 'cubic-bezier(0.22, 1, 0.36, 1)') {
  const el = fab.value!
  el.style.transitionDuration = mql.matches ? '0ms' : \`\${ms}ms\`
  el.style.transitionTimingFunction = ease
  el.style.transform = \`translate(\${cx - hit() / 2}px, \${cy - hit() / 2}px) scale(var(--fx-dock-scale, 1))\`
}

function measure() {
  const r = root.value!.getBoundingClientRect()
  anchor = { l: r.left, t: r.top }
  W = r.width
  H = r.height
  for (const d of dodgers) {
    // 先清掉让开位移，读到的才是图标本来的位置
    d.el.style.transform = ''
    const b = d.el.getBoundingClientRect()
    d.bx = b.left + b.width / 2 - anchor.l
    d.by = b.top + b.height / 2 - anchor.t
  }
}

function edgePos(gap: number) {
  if (edge === 'left') cx = gap
  else if (edge === 'right') cx = W - gap
  else if (edge === 'top') cy = gap
  else cy = H - gap
  cx = clamp(cx, 0, W)
  cy = clamp(cy, 0, H)
}

function chooseEdge(byVelocity: boolean) {
  if (byVelocity && samples.length > 1) {
    const a = samples[0], b = samples[samples.length - 1]
    const dt = Math.max(b.t - a.t, 1)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt
    // 甩动时按速度方向选边，只按距离会朝反方向回弹
    if (Math.hypot(vx, vy) > 0.2) {
      edge = Math.abs(vx) >= Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'bottom' : 'top')
      return
    }
  }
  // 数组顺序保证距离相等时优先左右边
  edge = ([['left', cx], ['right', W - cx], ['top', cy], ['bottom', H - cy]] as [Edge, number][]).sort((p, q) => p[1] - q[1])[0][0]
}

function dodge() {
  for (const d of dodgers) {
    const dx = d.bx - cx, dy = d.by - cy, dist = Math.hypot(dx, dy)
    if (dist >= props.avoidRadius || dist < 0.01) {
      d.el.style.transform = ''
      continue
    }
    // 各自按距离反向让开，互不叠加
    const k = (1 - dist / props.avoidRadius) * props.avoidOffset
    d.el.style.transform = \`translate(\${(dx / dist) * k}px, \${(dy / dist) * k}px)\`
  }
}

// 吸附途中图标继续让开，停稳后再补一次，让离开感应范围的图标回位
function settle(ms: number) {
  dodge()
  clearTimeout(settleTimer)
  settleTimer = setTimeout(dodge, ms + 40)
}

function dockToNearest(byVelocity: boolean) {
  docked = true
  chooseEdge(byVelocity)
  edgePos(0)
  place(props.snapDuration)
  settle(props.snapDuration)
}

function toggle() {
  if (docked) {
    docked = false
    edgePos(floatGap())
    place(260, 'ease-out')
    settle(260)
  } else dockToNearest(false)
}

function onDown(e: PointerEvent) {
  if (dragging) return
  pid = e.pointerId
  const el = fab.value!
  el.setPointerCapture(e.pointerId)
  const m = el.style.transform === 'none' ? null : new DOMMatrixReadOnly(getComputedStyle(el).transform)
  // 吸附动画中途被抓住时从画面上的当前位置继续，不跳回起点
  if (m) {
    cx = clamp(m.e + hit() / 2, 0, W)
    cy = clamp(m.f + hit() / 2, 0, H)
  }
  dragging = true
  far = false
  downX = e.clientX
  downY = e.clientY
  samples = [{ t: performance.now(), x: cx, y: cy }]
  el.classList.add('is-dragging')
  root.value!.classList.add('is-dragging')
  place(0)
}

function onMove(e: PointerEvent) {
  if (!dragging || e.pointerId !== pid) return
  // 指针事件高频触发，用 rAF 合并成一帧一次
  pending = e
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    if (!pending || !dragging) return
    if (Math.hypot(pending.clientX - downX, pending.clientY - downY) > 6) far = true
    // 中心限制在画布内，防止完全拖出
    cx = clamp(pending.clientX - anchor.l, 0, W)
    cy = clamp(pending.clientY - anchor.t, 0, H)
    samples.push({ t: performance.now(), x: cx, y: cy })
    if (samples.length > 6) samples.shift()
    place(0)
    dodge()
  })
}

function onUp(e: PointerEvent) {
  if (!dragging || e.pointerId !== pid) return
  dragging = false
  fab.value!.classList.remove('is-dragging')
  root.value!.classList.remove('is-dragging')
  // 拖过就按速度吸附，原地松手等同一次点击
  if (far) dockToNearest(true)
  else toggle()
  pending = null
}

// 指针点击已由 pointerup 处理，detail 为 0 的是键盘 Enter / Space 触发的
function onClick(e: MouseEvent) {
  if (e.detail === 0) toggle()
}

onMounted(() => {
  mql = matchMedia('(prefers-reduced-motion: reduce)')
  dodgers = [...root.value!.querySelectorAll<HTMLElement>('[data-fx-dodge]')].map((el) => ({ el, bx: 0, by: 0 }))
  const el = fab.value!
  el.style.setProperty('--fx-d', \`\${props.diameter}px\`)
  el.style.setProperty('--fx-hit', \`\${hit()}px\`)
  measure()
  // 初始：右下角完整浮出
  cx = W - floatGap()
  cy = H - floatGap()
  place(0)
  // 容器尺寸变化时重算贴边位置，按钮保持当前半藏/浮出状态
  ro = new ResizeObserver(() => {
    measure()
    edgePos(docked ? 0 : floatGap())
    place(0)
  })
  ro.observe(root.value!)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  clearTimeout(settleTimer)
  ro?.disconnect()
})
<\/script>

<template>
  <div ref="root" class="fx-dock" v-bind="rootAttrs">
    <slot />
    <button ref="fab" type="button" class="fx-dock__fab" v-bind="fabAttrs"
      @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @click="onClick">
      <span class="fx-dock__face" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="12" cy="12" r="6.5" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
          <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
        </svg>
      </span>
    </button>
  </div>
</template>

<style scoped>
.fx-dock { position: relative; width: 100%; height: 300px; overflow: hidden; }
.fx-dock__fab {
  position: absolute; left: 0; top: 0; display: grid; place-items: center;
  width: var(--fx-hit, 56px); height: var(--fx-hit, 56px); padding: 0; border: 0;
  border-radius: 50%; background: transparent; cursor: grab;
  /* 手机上按住拖动不被浏览器手势抢走 */
  touch-action: none;
  box-shadow: 0 6px 18px color-mix(in srgb, var(--fx-ink, #16181d) 18%, transparent);
  transition-property: transform, box-shadow;
  transition-duration: 0ms;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-dock__fab.is-dragging { cursor: grabbing; --fx-dock-scale: 1.06; box-shadow: 0 12px 28px color-mix(in srgb, var(--fx-ink, #16181d) 32%, transparent); }
.fx-dock__face {
  display: grid; place-items: center; width: var(--fx-d, 56px); height: var(--fx-d, 56px);
  border-radius: 50%; background: var(--fx-accent, #e5482d); color: var(--fx-ink, #16181d);
}
.fx-dock__fab:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 3px; }
/* 按钮离开后图标用 240ms ease-out 回位；拖动期间直接跟指针，不要缓动拖尾 */
:slotted([data-fx-dodge]) { transition: transform 240ms ease-out; }
.fx-dock.is-dragging :slotted([data-fx-dodge]) { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .fx-dock__fab, :slotted([data-fx-dodge]) { transition: none; }
}
</style>
`;export{e as default};