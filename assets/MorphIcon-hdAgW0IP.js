var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

type IconName = 'menu' | 'close' | 'back'
type LineName = 'top' | 'mid' | 'bottom'

const props = withDefaults(
  defineProps<{
    /** 图标形变总时长，单位毫秒；减弱动态时视为 0 */
    duration?: number
    /** 线条位移、旋转、伸缩使用的缓动曲线 */
    easing?: string
    /** 线条粗细，单位像素，最大不超过 size/8，避免小尺寸下糊成一团 */
    strokeWidth?: number
    /** 图标可视尺寸，单位像素 */
    size?: number
    /** 初始显示的图标状态，非法值回退到 menu */
    initialIcon?: IconName
    /** 禁用按钮：不响应点击，也没有按下缩放 */
    disabled?: boolean
  }>(),
  {
    duration: 320,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    strokeWidth: 2,
    size: 24,
    initialIcon: 'menu',
    disabled: false,
  },
)

// 三种图标共用同一组三条线条，坐标全部基于 24×24 网格，按 size 等比缩放
const GEOMETRY: Record<IconName, Record<LineName, { x: number; y: number; r: number; len: number }>> = {
  menu: { top: { x: 12, y: 7, r: 0, len: 16 }, mid: { x: 12, y: 12, r: 0, len: 16 }, bottom: { x: 12, y: 17, r: 0, len: 16 } },
  close: { top: { x: 12, y: 12, r: 45, len: 16 }, mid: { x: 12, y: 12, r: 0, len: 0 }, bottom: { x: 12, y: 12, r: -45, len: 16 } },
  back: { top: { x: 9, y: 9, r: 45, len: 10 }, mid: { x: 12, y: 12, r: 0, len: 16 }, bottom: { x: 9, y: 15, r: -45, len: 10 } },
}

const ORDER: IconName[] = ['menu', 'close', 'back']
const LINES: LineName[] = ['top', 'mid', 'bottom']
// 中线条进入各状态时的延迟，占 duration 的比例
const MID_DELAY: Record<IconName, number> = { menu: 0, close: 0.12, back: 0.08 }
const LABELS: Record<IconName, string> = { menu: '菜单', close: '关闭', back: '返回' }

const icon = ref<IconName>(ORDER.includes(props.initialIcon) ? props.initialIcon : 'menu')
const pressed = ref(false)
const reduced = ref(false)
let mql: MediaQueryList | undefined

function onReduceChange(e: MediaQueryListEvent) {
  reduced.value = e.matches
}

onMounted(() => {
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mql.matches
  mql.addEventListener('change', onReduceChange)
})

onBeforeUnmount(() => mql?.removeEventListener('change', onReduceChange))

const scale = computed(() => props.size / 24)
const stroke = computed(() => Math.max(0.5, Math.min(props.strokeWidth, props.size / 8)))
const activeDuration = computed(() => (reduced.value ? 0 : props.duration))

// 连点时改的就是 transition 的目标值，浏览器会从当前视觉状态重新插值，不会排队
const buttonStyle = computed(() => ({
  transform: pressed.value ? 'scale(0.96)' : 'scale(1)',
  transitionDuration: \`\${pressed.value ? 100 : Math.round(activeDuration.value * 0.4)}ms\`,
  transitionTimingFunction: props.easing,
}))

function lineStyle(which: LineName) {
  const g = GEOMETRY[icon.value][which]!
  const s = scale.value
  return {
    width: \`\${g.len * s}px\`,
    height: \`\${stroke.value}px\`,
    opacity: icon.value === 'close' && which === 'mid' ? '0' : '1',
    transform: \`translate(-50%, -50%) translate(\${(g.x - 12) * s}px, \${(g.y - 12) * s}px) rotate(\${g.r}deg)\`,
    transitionDuration: \`\${activeDuration.value}ms\`,
    transitionDelay: which === 'mid' ? \`\${Math.round(activeDuration.value * MID_DELAY[icon.value])}ms\` : '0ms',
    transitionTimingFunction: props.easing,
  }
}

function cycle() {
  if (props.disabled) return
  icon.value = ORDER[(ORDER.indexOf(icon.value) + 1) % ORDER.length]!
}

function onPointerDown() {
  if (props.disabled) return
  pressed.value = true
}

function onPointerUp() {
  pressed.value = false
}
<\/script>

<template>
  <button
    type="button"
    class="fx-morph"
    :class="{ 'is-pressed': pressed }"
    :style="buttonStyle"
    :disabled="disabled"
    :aria-label="LABELS[icon]"
    @click="cycle"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @pointerleave="onPointerUp"
  >
    <span class="fx-morph__box" :style="{ width: \`\${size}px\`, height: \`\${size}px\` }" aria-hidden="true">
      <span v-for="w in LINES" :key="w" class="fx-morph__line" :style="lineStyle(w)" />
    </span>
  </button>
</template>

<style scoped>
.fx-morph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--fx-ink, #16181d);
  cursor: pointer;
  transition-property: transform, background-color;
}
.fx-morph.is-pressed {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 8%, var(--fx-surface, #fff));
}
.fx-morph:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-morph:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.fx-morph__box {
  position: relative;
  display: block;
}
.fx-morph__line {
  position: absolute;
  left: 50%;
  top: 50%;
  /* 圆头端点，变形中途不会出现尖角 */
  border-radius: 999px;
  background: currentColor;
  transition-property: transform, width, opacity;
}
@media (prefers-reduced-motion: reduce) {
  .fx-morph,
  .fx-morph__line {
    transition: none;
  }
}
</style>
`;export{e as default};