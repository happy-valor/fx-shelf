var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 下划线粗细，单位 px */
    thickness?: number
    /** 下划线画入时长，单位 ms */
    duration?: number
    /** 下划线向右退出时长，单位 ms */
    exitDuration?: number
    /** 画入缓动曲线；退出固定使用 ease-out */
    ease?: string
    /** 下划线与文字基线之间的间距，单位 px */
    offset?: number
  }>(),
  { thickness: 2, duration: 280, exitDuration: 220, ease: 'cubic-bezier(0.22, 0.61, 0.36, 1)', offset: 3 },
)

const link = ref<HTMLAnchorElement>()
const bar = ref<HTMLSpanElement>()
const lowContrast = ref(false)

let mq: MediaQueryList | null = null
let hovering = false
let focused = false
let resetTimer = 0

function parseColor(v: string): [number, number, number] | null {
  const rgb = v.match(/rgba?\\(\\s*([\\d.]+)[ ,]+([\\d.]+)[ ,]+([\\d.]+)/)
  if (rgb) return [+rgb[1]!, +rgb[2]!, +rgb[3]!]
  const hex = v.trim().match(/^#([\\da-f]{3}|[\\da-f]{6})$/i)
  if (!hex) return null
  const s = hex[1]!.length === 3 ? [...hex[1]!].map((c) => c + c).join('') : hex[1]!
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]
}

function luminance(c: [number, number, number]) {
  const lin = c.map((x) => {
    const y = x / 255
    return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!
}

// 强调色和底色对比不足时，下划线回退成文字色，动画保持不变
function refreshColor() {
  const el = bar.value
  if (!el) return
  const cs = getComputedStyle(el)
  const accent = parseColor(cs.backgroundColor)
  const surface = parseColor(cs.getPropertyValue('--fx-surface'))
  if (!accent || !surface) return
  const la = luminance(accent)
  const ls = luminance(surface)
  const ratio = (Math.max(la, ls) + 0.05) / (Math.min(la, ls) + 0.05)
  lowContrast.value = ratio < 3
}

// 计算样式里的 inset 会被解析成 px，换算回百分比才能拿到过渡途中的右边界
function currentRight(el: HTMLElement) {
  const inner = getComputedStyle(el).clipPath.match(/inset\\(([^)]+)\\)/)
  if (!inner) return 0
  const nums = inner[1]!.trim().split(/\\s+/).map((v) => parseFloat(v) || 0)
  const w = el.offsetWidth || 1
  return ((w - nums[1]!) / w) * 100
}

function show() {
  const el = bar.value
  if (!el) return
  // 上一次退出留下的复位不能打断画入
  clearTimeout(resetTimer)
  refreshColor()
  el.style.transition = \`clip-path \${mq?.matches ? 0 : props.duration}ms \${props.ease}\`
  el.style.clipPath = 'inset(0 0% 0 0%)'
}

function hide() {
  const el = bar.value
  if (!el) return
  // 右边界停在当前结束位置，左边界追到它；过渡起点就是当前值，中途反复悬停也不跳
  const right = currentRight(el)
  el.style.transition = \`clip-path \${mq?.matches ? 0 : props.exitDuration}ms ease-out\`
  el.style.clipPath = \`inset(0 \${100 - right}% 0 \${right}%)\`
  // 擦除结束后复位成贴着左端的隐藏态，下次画入仍从文字左侧起步
  if (!mq?.matches) {
    resetTimer = window.setTimeout(() => {
      el.style.transition = 'none'
      el.style.clipPath = 'inset(0 100% 0 0%)'
    }, props.exitDuration + 20)
  }
}

function sync() {
  if (hovering || focused) show()
  else hide()
}

// 没有 href 的 a 按禁用链接处理：不动画，也不显示下划线
function enabled() {
  return link.value?.hasAttribute('href') ?? false
}

function onEnter() {
  if (!enabled()) return
  hovering = true
  sync()
}

function onLeave() {
  hovering = false
  sync()
}

function onFocus(e: FocusEvent) {
  if (!enabled() || !(e.target instanceof HTMLElement && e.target.matches(':focus-visible'))) return
  focused = true
  sync()
}

function onBlur() {
  focused = false
  sync()
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  refreshColor()
})

onBeforeUnmount(() => clearTimeout(resetTimer))
<\/script>

<template>
  <a
    ref="link"
    class="fx-underline"
    :style="{ '--fx-ul-thickness': thickness + 'px', '--fx-ul-offset': offset + 'px' }"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @focusin="onFocus"
    @focusout="onBlur"
  >
    <slot />
    <span ref="bar" class="fx-underline__bar" :class="{ 'is-ink': lowContrast }" aria-hidden="true"></span>
  </a>
</template>

<style scoped>
.fx-underline {
  position: relative;
  display: inline-block;
  /* 强制单行，下划线才能和文字同宽；长文案由外层换行或省略 */
  white-space: nowrap;
  color: var(--fx-ink, #16181d);
  text-decoration: none;
}
.fx-underline__bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(0.2em - var(--fx-ul-offset, 3px));
  height: var(--fx-ul-thickness, 2px);
  background: var(--fx-accent, #e5482d);
  /* 隐藏态贴着左端而不是整条透明，进入动画从左侧生长 */
  clip-path: inset(0 100% 0 0);
  pointer-events: none;
}
.fx-underline__bar.is-ink {
  background: var(--fx-ink, #16181d);
}
.fx-underline:focus-visible {
  outline: 2px solid color-mix(in oklab, var(--fx-accent, #e5482d) 55%, transparent);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-underline__bar {
    transition: none;
  }
}
</style>
`;export{e as default};