var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 箭头横向拉伸距离，单位 px，建议 2～8；为 0 时完全不做形变 */
    stretch?: number
    /** 箭头头部纵向压缩比例，0～0.35，越大越显挤压 */
    squeeze?: number
    /** 进入动效时长（ms），离开恢复自动取 1.15 倍 */
    duration?: number
    /** 箭头线宽（px），用于匹配不同尺寸图标 */
    strokeWidth?: number
  }>(),
  { stretch: 4, squeeze: 0.12, duration: 220, strokeWidth: 2 },
)

const root = ref<HTMLSpanElement>()
const active = ref(false)
let parent: HTMLElement | null = null
let touchTimer = 0

// squeeze 超过 0.35 会把头部压到看不见，钳住上限（变量名避开 props.squeeze）
const clampedSqueeze = computed(() => Math.min(Math.max(props.squeeze, 0), 0.35))

// 变量挂在外层，CSS 里 transform 引用它们；stretch 为 0 时不下发 --sa-sx，
// var 取不到值会让整条 transform 失效，等于没有任何形变
const vars = computed(() => ({
  '--sa-dur': \`\${props.duration}ms\`,
  '--sa-back': \`\${Math.round(props.duration * 1.15)}ms\`,
  ...(props.stretch === 0
    ? {}
    : {
        '--sa-sx': String(1 + props.stretch / 14),
        '--sa-tx': \`\${props.stretch}px\`,
        '--sa-sy': String(1 - clampedSqueeze.value),
      }),
}))

function enter() {
  active.value = true
}

function leave() {
  active.value = false
}

function onFocusIn(e: FocusEvent) {
  // 触屏点击也会 focus，只有键盘导航到达才点亮
  active.value = (e.target as HTMLElement).matches(':focus-visible')
}

function onTouch(e: PointerEvent) {
  if (e.pointerType !== 'touch') return
  // 触屏没有 hover，点一下短暂激活，让「可进入」的提示在手机上也不缺席
  active.value = true
  clearTimeout(touchTimer)
  touchTimer = window.setTimeout(leave, props.duration * 2)
}

onMounted(() => {
  // 列表里被悬停的是整行而不是 24px 的图标，感应挂在父元素上
  parent = root.value?.parentElement ?? null
  if (!parent) return
  parent.addEventListener('mouseenter', enter)
  parent.addEventListener('mouseleave', leave)
  parent.addEventListener('focusin', onFocusIn)
  parent.addEventListener('focusout', leave)
  parent.addEventListener('pointerdown', onTouch)
})

onBeforeUnmount(() => {
  clearTimeout(touchTimer)
  if (!parent) return
  parent.removeEventListener('mouseenter', enter)
  parent.removeEventListener('mouseleave', leave)
  parent.removeEventListener('focusin', onFocusIn)
  parent.removeEventListener('focusout', leave)
  parent.removeEventListener('pointerdown', onTouch)
})
<\/script>

<template>
  <span
    ref="root"
    class="fx-sa"
    :class="{ 'is-active': active }"
    :style="vars"
    aria-hidden="true"
  >
    <svg class="fx-sa__svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <g class="fx-sa__stem"><path :stroke-width="strokeWidth" d="M5 12h14" /></g>
      <g class="fx-sa__head"><path :stroke-width="strokeWidth" d="M12 5l7 7-7 7" /></g>
    </svg>
  </span>
</template>

<style scoped>
.fx-sa {
  display: inline-flex;
  color: var(--fx-ink, #16181d);
}
.fx-sa__svg {
  display: block;
  /* stretch 较大时头部会越出 24 的视野，裁掉会削尖箭镞 */
  overflow: visible;
}
/* fill-box 把原点锚在图形自身包围盒上，尺寸改了也不会错位 */
.fx-sa__stem {
  transform-box: fill-box;
  transform-origin: left center;
  transition: transform var(--sa-back) cubic-bezier(0.3, 0, 0.2, 1);
}
.fx-sa__head {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform var(--sa-back) cubic-bezier(0.3, 0, 0.2, 1);
}
/* 默认规则带的是「离开」的时长和缓动；激活规则覆盖成「进入」的 */
.fx-sa.is-active .fx-sa__stem {
  transform: scaleX(var(--sa-sx));
  transition: transform var(--sa-dur) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-sa.is-active .fx-sa__head {
  transform: translateX(var(--sa-tx)) scaleY(var(--sa-sy));
  transition: transform var(--sa-dur) cubic-bezier(0.2, 0.8, 0.2, 1);
}
[dir='rtl'] .fx-sa__svg {
  transform: scaleX(-1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-sa .fx-sa__stem,
  .fx-sa .fx-sa__head,
  .fx-sa.is-active .fx-sa__stem,
  .fx-sa.is-active .fx-sa__head {
    transition: none;
    transform: none;
  }
}
</style>
`;export{e as default};