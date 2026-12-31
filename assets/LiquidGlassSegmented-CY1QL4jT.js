var e=`<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 分段项文本，按从左到右顺序排列 */
    items?: string[]
    /** 一次切换的总时长，单位毫秒 */
    duration?: number
    /** 拉伸幅度；1 表示刚好覆盖旧项与新项之间的跨度，大于 1 更像液滴 */
    stretch?: number
    /** 选中块玻璃填充强度，取值 0 到 1 */
    glassOpacity?: number
  }>(),
  { items: () => ['概览', '报表', '设置'], duration: 420, stretch: 1.18, glassOpacity: 0.16 },
)

const root = ref<HTMLElement>()
const pill = ref<HTMLElement>()
const active = ref(0)
// 先量好位置再显示选中块，避免入场瞬间出现在左上角
const shown = ref(false)
const reduced = ref(false)

type Box = { x: number; w: number; top: number; h: number }
let boxes: Box[] = []
let observer: ResizeObserver | undefined
let motionQuery: MediaQueryList

function measure() {
  const el = root.value
  if (!el) return
  const cr = el.getBoundingClientRect()
  boxes = [...el.querySelectorAll<HTMLElement>('.fx-lg__item')].map((n) => {
    const r = n.getBoundingClientRect()
    return { x: r.left - cr.left, w: r.width, top: r.top - cr.top, h: r.height }
  })
}

// resize / 减弱动态时不走动画：掐掉进行中的动画，直接贴到当前选中项
function snap() {
  const el = pill.value
  const b = boxes[active.value]
  if (!el || !b) return
  el.getAnimations().forEach((a) => a.cancel())
  place(el, b.x, b.w, b.top, b.h)
  shown.value = true
}

function place(el: HTMLElement, x: number, w: number, top: number, h: number) {
  el.style.transform = \`translateX(\${x}px)\`
  el.style.width = \`\${w}px\`
  el.style.top = \`\${top}px\`
  el.style.height = \`\${h}px\`
}

// disabled 的 button 浏览器不派发 click，禁用项天然不会走到这里
function select(i: number) {
  const el = pill.value
  // 只有一项或点的就是当前项：不播拉伸动画
  if (!el || i === active.value || !boxes[i] || boxes.length < 2) return
  active.value = i
  if (reduced.value) {
    snap()
    return
  }
  // 快速连点：用实时计算样式取选中块当前的位置和宽度做起点，不跳变
  const cs = getComputedStyle(el)
  const x0 = new DOMMatrixReadOnly(cs.transform).m41
  const w0 = parseFloat(cs.width)
  // 连点时掐掉旧动画，起点用上面刚读到的实时位置
  el.getAnimations().forEach((a) => a.cancel())
  const b = boxes[i]
  const host = root.value!
  const pad = parseFloat(getComputedStyle(host).paddingLeft) || 0
  const rightward = b.x + b.w / 2 >= x0 + w0 / 2
  // 拉伸终点：覆盖旧端到新端的整段跨度，再按 stretch 放大；短距离时收进容器内边距
  const span = rightward ? b.x + b.w - x0 : x0 + w0 - b.x
  const room = rightward ? host.clientWidth - pad - x0 : x0 + w0 - pad
  const w = Math.min(w0 + Math.max(span - w0, 0) * Math.max(props.stretch, 0), room)
  const sx = rightward ? x0 : x0 + w0 - w
  const anim = el.animate(
    [
      { transform: \`translateX(\${x0}px)\`, width: \`\${w0}px\`, easing: 'cubic-bezier(0.22, 0.9, 0.3, 1)' },
      { transform: \`translateX(\${sx}px)\`, width: \`\${w}px\`, offset: 0.55, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
      { transform: \`translateX(\${b.x}px)\`, width: \`\${b.w}px\` },
    ],
    { duration: Math.max(props.duration, 1) },
  )
  // 动画不留 fill，结束后把终值落到内联样式，下一次连点才能读到正确起点
  anim.onfinish = () => {
    el.style.transform = \`translateX(\${b.x}px)\`
    el.style.width = \`\${b.w}px\`
  }
}

function onMotionChange() {
  reduced.value = motionQuery.matches
}

onMounted(() => {
  measure()
  // 先渲染出选中块，DOM 更新后再就位，入场不会从左上角滑进来
  shown.value = true
  void nextTick(snap)
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
  observer = new ResizeObserver(() => {
    measure()
    snap()
  })
  observer.observe(root.value!)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  motionQuery?.removeEventListener('change', onMotionChange)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-lg"
    :style="{ '--fx-lg-fill': \`\${Math.min(Math.max(glassOpacity, 0), 1) * 100}%\` }"
  >
    <span v-if="shown" ref="pill" class="fx-lg__pill" aria-hidden="true"></span>
    <button
      v-for="(item, i) in items"
      :key="\`\${i}-\${item}\`"
      type="button"
      class="fx-lg__item"
      :class="{ 'fx-lg__item--on': i === active }"
      :aria-pressed="i === active"
      @click="select(i)"
    >
      {{ item }}
    </button>
  </div>
</template>

<style scoped>
.fx-lg {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 5px;
  max-width: 100%;
  border-radius: 14px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fx-ink, #16181d) 10%, transparent);
}
.fx-lg__pill {
  position: absolute;
  left: 0;
  top: 0;
  border-radius: 10px;
  background: color-mix(in srgb, var(--fx-accent, #e5482d) var(--fx-lg-fill, 16%), transparent);
  /* 描边取强调色调淡，上缘高光取底色调出，阴影只用黑色透明度 */
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--fx-accent, #e5482d) 35%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--fx-surface, #fff) 65%, transparent),
    0 3px 10px rgb(0 0 0 / 0.12);
  pointer-events: none;
}
.fx-lg__item {
  position: relative;
  z-index: 1;
  padding: 10px 18px;
  border: 0;
  border-radius: 10px;
  background: none;
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 16px;
  cursor: pointer;
  transition-property: color;
  transition-duration: 0.25s;
}
.fx-lg__item--on {
  color: var(--fx-accent, #e5482d);
}
.fx-lg__item:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-lg__item {
    transition-property: none;
  }
}
</style>
`;export{e as default};