var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前选中项标识；为空时不显示指示条。与导航项上的 data-fx-item 值对应 */
    active?: string | number
    /** 指示条从旧位置滑到新位置的动画时长，单位毫秒 */
    duration?: number
    /** 指示条移动和宽度变化的 CSS 缓动曲线 */
    easing?: string
    /** 指示条粗细，单位像素 */
    thickness?: number
    /** 指示条与导航项内容底部之间的间距，单位像素 */
    offset?: number
  }>(),
  { active: '', duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', thickness: 2, offset: 4 },
)

// active 由父组件持有，这里只把被点项的标识回抛，配合 v-model:active 用
const emit = defineEmits<{ 'update:active': [id: string] }>()

const nav = ref<HTMLElement>()
const shown = ref(false)
// 指示条先不带过渡就位，下一帧再挂上过渡，避免入场时滑一段
const ready = ref(false)
const reduced = ref(false)
const bar = ref({ left: 0, top: 0, width: 0 })
let frame = 0
let observer: MutationObserver | undefined
let motionQuery: MediaQueryList

function measure() {
  const el = nav.value
  if (!el) return
  const key = String(props.active)
  // 标识值可能含特殊字符，不走属性选择器转义，直接遍历比对 dataset
  const item = [...el.querySelectorAll<HTMLElement>('[data-fx-item]')].find((n) => n.dataset.fxItem === key)
  if (!key || !item) {
    shown.value = false
    return
  }
  const nr = el.getBoundingClientRect()
  const r = item.getBoundingClientRect()
  // 加上容器滚动量，指示条横向滚动时仍贴在导航项下面
  bar.value = {
    left: r.left - nr.left + el.scrollLeft,
    top: r.bottom - nr.top + el.scrollTop + props.offset,
    width: r.width,
  }
  shown.value = true
}

// 快速连点时直接改目标值，CSS 过渡会从指示条当前实际位置继续走，不排队
function scheduleMeasure() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(measure)
}

// resize、增删导航项：先摘掉过渡直接对齐，下一帧再恢复动画能力
function snap() {
  ready.value = false
  measure()
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    ready.value = true
  })
}

// disabled 的 button 浏览器不派发 click，不必额外判断禁用项
function onClick(e: MouseEvent) {
  const item = (e.target as HTMLElement).closest('[data-fx-item]') as HTMLElement | null
  if (!item || !nav.value?.contains(item)) return
  const id = item.dataset.fxItem!
  if (id !== String(props.active)) emit('update:active', id)
}

function onMotionChange() {
  reduced.value = motionQuery.matches
}

onMounted(() => {
  measure()
  frame = requestAnimationFrame(() => {
    ready.value = true
  })
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
  window.addEventListener('resize', snap)
  observer = new MutationObserver(scheduleMeasure)
  observer.observe(nav.value!, { childList: true, subtree: true, characterData: true })
})

watch(
  () => [props.active, props.thickness, props.offset],
  () => measure(),
)

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  window.removeEventListener('resize', snap)
  motionQuery?.removeEventListener('change', onMotionChange)
})
<\/script>

<template>
  <nav
    ref="nav"
    class="fx-nav"
    :style="{ paddingBottom: \`\${thickness + offset}px\` }"
    @click="onClick"
  >
    <slot />
    <span
      v-if="shown"
      class="fx-nav__bar"
      :class="{ 'fx-nav__bar--ready': ready }"
      :style="{
        transform: \`translateX(\${bar.left}px)\`,
        top: \`\${bar.top}px\`,
        width: \`\${bar.width}px\`,
        height: \`\${thickness}px\`,
        transitionDuration: reduced ? '0ms' : \`\${duration}ms\`,
        transitionTimingFunction: easing,
      }"
      aria-hidden="true"
    ></span>
  </nav>
</template>

<style scoped>
.fx-nav {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  overflow-x: auto;
  color: var(--fx-ink, #16181d);
}
.fx-nav__bar {
  position: absolute;
  left: 0;
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
  /* 指示条不该挡下面的导航项点击 */
  pointer-events: none;
}
.fx-nav__bar--ready {
  transition-property: transform, width;
}
@media (prefers-reduced-motion: reduce) {
  .fx-nav__bar--ready {
    transition-property: none;
  }
}
</style>
`;export{e as default};