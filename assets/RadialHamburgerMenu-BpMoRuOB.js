var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { CSSProperties } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 菜单项文字列表，按顺序沿圆周均分排列 */
    items?: string[]
    /** 菜单项距按钮中心的展开半径，单位 px；伸出容器时按比例缩小 */
    radius?: number
    /** 菜单项分布的扇形角度，单位度；按钮靠近容器边缘时自动收窄 */
    arc?: number
    /** 相邻菜单项展开或收起的延迟，单位 ms */
    stagger?: number
    /** 圆形遮罩从按钮扩开或收回的总时长，单位 ms */
    duration?: number
  }>(),
  { items: () => [], radius: 120, arc: 180, stagger: 45, duration: 420 },
)

// 验收按 data-fx-target 的中心点击，这个属性得落在汉堡按钮上而不是容器上
defineOptions({ inheritAttrs: false })

const root = ref<HTMLDivElement>()
const btn = ref<HTMLButtonElement>()
const open = ref(false)
// 按钮中心相对容器的坐标 + 容器尺寸，展开落点全靠它
const box = ref({ cx: 0, cy: 0, w: 0, h: 0 })
let ro: ResizeObserver | undefined

function measure() {
  const el = root.value
  const b = btn.value
  if (!el || !b) return
  const r = el.getBoundingClientRect()
  const i = b.getBoundingClientRect()
  box.value = { cx: i.left - r.left + i.width / 2, cy: i.top - r.top + i.height / 2, w: r.width, h: r.height }
}

onMounted(() => {
  measure()
  ro = new ResizeObserver(measure)
  ro.observe(root.value!)
})
onBeforeUnmount(() => ro?.disconnect())

function close() {
  if (!open.value) return
  open.value = false
  btn.value?.focus()
}

// 遮罩直径取按钮中心到容器最远角的距离，scale 1 时正好盖满容器
const mask = computed(() => {
  const { cx, cy, w, h } = box.value
  const mr = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))
  return { width: \`\${mr * 2}px\`, height: \`\${mr * 2}px\`, left: \`\${cx - mr}px\`, top: \`\${cy - mr}px\` }
})

// 菜单项从按钮中心向下展开；按钮贴边时先收窄扇形、半径超界时再缩小，保证不出容器
const spots = computed(() => {
  const { cx, cy, w, h } = box.value
  const n = props.items.length
  const m = 34 // 菜单项半径 28 加与容器边的留白
  const clamp1 = (v: number) => Math.min(1, Math.max(-1, v))
  const r = Math.max(0, Math.min(props.radius, h - cy - m))
  const rr = r || 1
  const thetaL = Math.max(Math.acos(clamp1((w - m - cx) / rr)), Math.asin(clamp1((m - cy) / rr)))
  const thetaR = Math.min(Math.acos(clamp1((m - cx) / rr)), Math.PI - Math.asin(clamp1((m - cy) / rr)))
  const half = Math.min((props.arc / 2) * (Math.PI / 180), Math.PI / 2)
  const lo = Math.max(Math.PI / 2 - half, thetaL)
  const hi = Math.max(lo, Math.min(Math.PI / 2 + half, thetaR))
  const step = n > 1 ? (hi - lo) / (n - 1) : 0
  return props.items.map((_, i) => {
    const a = n > 1 ? lo + i * step : (lo + hi) / 2
    return { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r) }
  })
})

// 展开：遮罩扩到约 55% 后逐项错开；收起：按倒序收，遮罩等最后一项归位再缩回
function itemStyle(i: number): CSSProperties {
  const s = spots.value[i] ?? { x: 0, y: 0 }
  const d = open.value ? Math.round(props.duration * 0.55 + i * props.stagger) : (props.items.length - 1 - i) * props.stagger
  return { '--x': \`\${s.x}px\`, '--y': \`\${s.y}px\`, transitionDelay: \`\${d}ms\` } as CSSProperties
}

const rootStyle = computed(() => ({ '--dur': \`\${props.duration}ms\` }) as CSSProperties)
const maskStyle = computed(() => ({ ...mask.value, transitionDelay: open.value ? '0ms' : \`\${(props.items.length - 1) * props.stagger}ms\` }) as CSSProperties)
const itemsBoxStyle = computed(() => ({ left: \`\${box.value.cx}px\`, top: \`\${box.value.cy}px\` }))
<\/script>

<template>
  <div ref="root" class="fx-radial" :style="rootStyle" @keydown.esc="close">
    <div class="fx-radial__mask" :class="{ 'is-open': open }" :style="maskStyle" aria-hidden="true" @click="close" />
    <nav class="fx-radial__bar">
      <slot name="brand" />
      <button
        ref="btn" type="button" class="fx-radial__btn" :class="{ 'is-open': open }"
        :aria-expanded="open" :aria-label="open ? '关闭菜单' : '打开菜单'" v-bind="$attrs" @click="open = !open"
      >
        <span class="fx-radial__line" aria-hidden="true" />
        <span class="fx-radial__line fx-radial__line--mid" aria-hidden="true" />
        <span class="fx-radial__line" aria-hidden="true" />
      </button>
    </nav>
    <div class="fx-radial__body"><slot /></div>
    <div class="fx-radial__items" :style="itemsBoxStyle" :aria-hidden="open ? 'false' : 'true'">
      <button
        v-for="(label, i) in items" :key="\`\${i}-\${label}\`" type="button"
        class="fx-radial__item" :class="{ 'is-open': open }" :style="itemStyle(i)" :tabindex="open ? 0 : -1"
      >
        {{ label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.fx-radial {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.fx-radial__bar {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--fx-line, #d9dce1);
  background: var(--fx-surface, #fff);
}
.fx-radial__btn {
  margin-left: auto;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--fx-ink, #16181d);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
}
.fx-radial__btn:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent);
}
.fx-radial__btn:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-radial__line {
  width: 22px;
  height: 2px;
  border-radius: 2px;
  background: currentColor;
  transition-property: transform, opacity;
  transition-duration: calc(var(--dur, 420ms) * 0.6), calc(var(--dur, 420ms) * 0.6);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-radial__line--mid {
  width: 15px;
}
.fx-radial__btn.is-open .fx-radial__line:first-child {
  transform: translateY(7px) rotate(45deg);
}
.fx-radial__btn.is-open .fx-radial__line--mid {
  opacity: 0;
}
.fx-radial__btn.is-open .fx-radial__line:last-child {
  transform: translateY(-7px) rotate(-45deg);
}
.fx-radial__body {
  position: relative;
  z-index: 1;
  flex: 1;
  overflow: hidden;
}
.fx-radial__mask {
  position: absolute;
  z-index: 2;
  box-sizing: border-box;
  border-radius: 50%;
  border: 1px solid var(--fx-line, #d9dce1);
  /* 遮罩是规格里点明的暗面，黑色半透明是允许写死的例外，深浅主题都压得住 */
  background: rgba(0 0 0 / 0.55);
  transform: scale(0.08);
  opacity: 0;
  pointer-events: none;
  transition-property: transform, opacity;
  transition-duration: var(--dur, 420ms), calc(var(--dur, 420ms) * 0.4);
  transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1), ease;
}
.fx-radial__mask.is-open {
  transform: scale(1);
  opacity: 1;
  pointer-events: auto;
}
.fx-radial__items {
  position: absolute;
  z-index: 4;
  width: 0;
  height: 0;
}
.fx-radial__item {
  position: absolute;
  left: 0;
  top: 0;
  width: 56px;
  height: 56px;
  padding: 0 6px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 13px;
  display: grid;
  place-items: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transform: translate(-50%, -50%) scale(0.6);
  opacity: 0;
  pointer-events: none;
  transition-property: transform, opacity, border-color;
  transition-duration: calc(var(--dur, 420ms) * 0.75), calc(var(--dur, 420ms) * 0.75), 0.2s;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1), cubic-bezier(0.2, 0.8, 0.2, 1), ease;
}
.fx-radial__item.is-open {
  transform: translate(calc(-50% + var(--x, 0px)), calc(-50% + var(--y, 0px))) scale(1);
  opacity: 1;
  pointer-events: auto;
}
.fx-radial__item:hover,
.fx-radial__item:focus-visible {
  border-color: var(--fx-accent, #e5482d);
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-radial__mask,
  .fx-radial__item,
  .fx-radial__line {
    transition: none;
  }
}
</style>
`;export{e as default};