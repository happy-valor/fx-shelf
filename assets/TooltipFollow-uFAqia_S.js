var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 提示框与图标之间的垂直距离，单位为 px */
    offset?: number
    /** 提示框移动、宽度和内容切换的基础时长，单位为 ms */
    duration?: number
    /** 提示框出现在图标上方还是下方 */
    placement?: 'top' | 'bottom'
    /** 提示框靠近视口边缘时保留的最小安全距离，单位为 px */
    edgePadding?: number
  }>(),
  { offset: 10, duration: 220, placement: 'top', edgePadding: 12 },
)

const root = ref<HTMLElement>()
const measure = ref<HTMLElement>()

const visible = ref(false)
const reduced = ref(false)
const curLabel = ref('')
const prevLabel = ref('')
// 每次切换加一，给两个文字 span 换 key，让 CSS 动画重放
const seq = ref(0)
const tipX = ref(0)
const tipY = ref(0)
const tipW = ref(0)
const arrowX = ref(0)

let active: HTMLElement | null = null
let mq: MediaQueryList | null = null
let frame = 0

// 减弱动态时所有时长归零：位置和内容照常切换，只是不再补间
function d() {
  return reduced.value ? 0 : props.duration
}

function show(el: HTMLElement) {
  if (el === active) return
  prevLabel.value = active ? curLabel.value : ''
  curLabel.value = el.dataset.tip ?? ''
  seq.value += 1
  active = el
  visible.value = true
  // 新文字渲染出来才能量到宽度，下一帧再定位，宽度从旧值平滑过渡到新值
  nextTick(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => place(el))
  })
}

const BUBBLE_PADDING = 12

function place(el: HTMLElement) {
  const r = root.value?.getBoundingClientRect()
  if (!r) return
  const b = el.getBoundingClientRect()
  const w = (measure.value?.offsetWidth ?? 0) + BUBBLE_PADDING * 2
  const cx = b.left + b.width / 2 - r.left
  const half = w / 2
  const min = props.edgePadding + half
  const max = r.width - props.edgePadding - half
  // 放不下就贴边；连边距都放不下时居中，箭头仍指回图标中心
  const center = min <= max ? Math.min(Math.max(cx, min), max) : r.width / 2
  tipW.value = w
  tipX.value = center
  tipY.value = props.placement === 'top' ? b.top - r.top - props.offset : b.bottom - r.top + props.offset
  arrowX.value = Math.min(Math.max(cx - (center - half), 10), Math.max(w - 10, 10))
}

function hide() {
  if (!active) return
  active = null
  prevLabel.value = ''
  visible.value = false
}

function onOver(e: PointerEvent) {
  if (e.pointerType === 'touch') return
  const el = (e.target as Element).closest?.('[data-tip]') as HTMLElement | null
  if (!el) return
  if (el.hasAttribute('disabled')) hide()
  else show(el)
}

function onOut(e: PointerEvent) {
  // 浏览器不给禁用按钮派发指针事件，从可用图标移向禁用图标时靠这里把提示框淡掉
  const to = (e.relatedTarget as Element | null)?.closest?.('[data-tip]') as HTMLElement | null
  if (to?.hasAttribute('disabled')) hide()
}

function onMq() {
  reduced.value = mq?.matches ?? false
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  mq.addEventListener('change', onMq)
})

onBeforeUnmount(() => {
  mq?.removeEventListener('change', onMq)
  cancelAnimationFrame(frame)
})

const wrapStyle = computed(() => ({
  top: \`\${tipY.value}px\`,
  transform: \`translateX(\${tipX.value}px)\`,
  transitionDuration: \`\${d()}ms\`,
}))

const bubbleStyle = computed(() => {
  const base = d()
  // 出现占 80% 时长、淡出占 70%，曲线也按规格分开
  const fade = visible.value ? Math.round(base * 0.8) : Math.round(base * 0.7)
  const ease = visible.value ? 'cubic-bezier(0.2, 0.8, 0.2, 1)' : 'cubic-bezier(0.4, 0, 0.2, 1)'
  return {
    width: \`\${tipW.value}px\`,
    opacity: visible.value ? 1 : 0,
    transform: \`translate(-50%, \${props.placement === 'top' ? '-100%' : '0'}) scale(\${visible.value ? 1 : 0.96})\`,
    transition: \`opacity \${fade}ms \${ease}, transform \${fade}ms \${ease}, width \${base}ms cubic-bezier(0.2, 0.8, 0.2, 1)\`,
  }
})

const curAnimStyle = computed(() => ({
  animationDuration: \`\${Math.round(d() * 0.6)}ms\`,
  // 旧文字在前 40% 淡完，新文字在后 60% 才淡入，两段不重叠
  animationDelay: \`\${Math.round(d() * 0.4)}ms\`,
}))

const prevAnimStyle = computed(() => ({
  animationDuration: \`\${Math.round(d() * 0.4)}ms\`,
}))
<\/script>

<template>
  <div
    ref="root"
    class="fx-tip"
    :class="\`fx-tip--\${placement}\`"
    @pointerover="onOver"
    @pointerout="onOut"
    @pointerleave="hide"
  >
    <slot />
    <!-- 隐藏量尺：先量出新文字宽度，提示框才有确定的宽度过渡 -->
    <span ref="measure" class="fx-tip__measure" aria-hidden="true">{{ curLabel }}</span>
    <div class="fx-tip__wrap" :style="wrapStyle" aria-hidden="true">
      <div class="fx-tip__bubble" :style="bubbleStyle">
        <span v-if="prevLabel" :key="\`p\${seq}\`" class="fx-tip__text fx-tip__text--out" :style="prevAnimStyle">{{ prevLabel }}</span>
        <span :key="\`c\${seq}\`" class="fx-tip__text fx-tip__text--in" :style="curAnimStyle">{{ curLabel }}</span>
        <span class="fx-tip__arrow" :style="{ left: \`\${arrowX}px\` }"></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-tip {
  position: relative;
  display: inline-flex;
}
.fx-tip__wrap {
  position: absolute;
  left: 0;
  pointer-events: none;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-tip__bubble {
  position: absolute;
  left: 0;
  box-sizing: content-box;
  height: 1.4em;
  padding: 6px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--fx-ink, #16181d) 16%, transparent);
  font-size: 13px;
  line-height: 1.4;
  white-space: nowrap;
}
.fx-tip__text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
.fx-tip__text--in {
  animation-name: fx-tip-fade-in;
  animation-fill-mode: both;
  animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-tip__text--out {
  animation-name: fx-tip-fade-out;
  animation-fill-mode: both;
  animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
.fx-tip__arrow {
  position: absolute;
  width: 8px;
  height: 8px;
  background: var(--fx-surface, #fff);
  border: 1px solid var(--fx-line, #d9dce1);
}
.fx-tip--top .fx-tip__arrow {
  bottom: -5px;
  transform: translateX(-50%) rotate(45deg);
  border-top: 0;
  border-right: 0;
}
.fx-tip--bottom .fx-tip__arrow {
  top: -5px;
  transform: translateX(-50%) rotate(45deg);
  border-bottom: 0;
  border-left: 0;
}
.fx-tip__measure {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  pointer-events: none;
  white-space: nowrap;
  font-size: 13px;
}
@keyframes fx-tip-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes fx-tip-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
</style>
`;export{e as default};