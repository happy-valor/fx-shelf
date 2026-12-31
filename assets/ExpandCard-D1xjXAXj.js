var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 高度与详情进入动画时长，单位毫秒 */
    duration?: number
    /** 高度变化使用的缓动曲线 */
    easing?: string
    /** 详情内容进入时向上偏移的距离，单位像素 */
    revealOffset?: number
    /** 收起状态卡片高度，单位像素 */
    collapsedHeight?: number
  }>(),
  { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', revealOffset: 16, collapsedHeight: 120 },
)

const root = ref<HTMLElement>()
const summary = ref<HTMLElement>()
const detail = ref<HTMLElement>()
const detailInner = ref<HTMLElement>()

const expanded = ref(false)
// 收起高度取 collapsedHeight 与摘要自然高度的较大值，标题摘要变长时不被裁切
const collapsedPx = ref(props.collapsedHeight)
const fullPx = ref(props.collapsedHeight)
const mounted = ref(false)

let mq: MediaQueryList | null = null
const reduceMotion = ref(false)
// 减弱动态时过渡时长写 0：不再自己动，点击展开收起的功能都还在
const motion = computed(() =>
  reduceMotion.value ? { dur: '0ms', ease: 'linear' } : { dur: \`\${props.duration}ms\`, ease: props.easing },
)
const anim = computed(() => ({
  transitionDuration: motion.value.dur,
  transitionTimingFunction: motion.value.ease,
}))
// 详情内容比卡片晚 15% 进场、走 85% 时长，和高度变化错开不抢戏
const innerAnim = computed(() => ({
  ...anim.value,
  transitionDelay: expanded.value ? \`\${Math.round(props.duration * 0.15)}ms\` : '0ms',
}))

// 详情为空或 collapsedHeight 已盖住全部内容时没有可展开的差值，点击和指示线都不动作
const canExpand = computed(() => fullPx.value > collapsedPx.value + 1)

function measure() {
  const el = root.value
  const sm = summary.value
  const dt = detail.value
  if (!el || !sm || !dt) return
  const cs = getComputedStyle(el)
  const pad = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth)
  collapsedPx.value = Math.max(props.collapsedHeight, sm.offsetHeight + pad)
  fullPx.value = collapsedPx.value + dt.scrollHeight
}

// 收起态详情高度为 0，内容换行或动态变化时靠 Observer 重新测量，展开态高度平滑跟随
let ro: ResizeObserver | null = null
watch(mounted, (on) => {
  if (!on) return
  ro?.disconnect()
  ro = new ResizeObserver(() => {
    if (expanded.value) nextTick(measure)
  })
  if (detailInner.value) ro.observe(detailInner.value)
})

function toggle() {
  if (!canExpand.value) return
  // 快速连点时只翻转状态，CSS 从当前实时高度继续过渡，不跳变
  expanded.value = !expanded.value
}

function onReduceChange() {
  if (mq) reduceMotion.value = mq.matches
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduceMotion.value = mq.matches
  mq.addEventListener('change', onReduceChange)
  mounted.value = true
  measure()
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
  mq?.removeEventListener('change', onReduceChange)
  mq = null
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-expand"
    :class="{ 'fx-expand--open': expanded }"
    :style="{
      height: \`\${expanded ? fullPx : collapsedPx}px\`,
      ...anim,
      '--fx-reveal': \`\${revealOffset}px\`,
    }"
  >
    <div ref="summary" class="fx-expand__summary">
      <slot name="summary" />
    </div>
    <div ref="detail" class="fx-expand__detail" :style="{ height: \`\${expanded ? fullPx - collapsedPx : 0}px\`, ...anim }">
      <div ref="detailInner" class="fx-expand__inner" :style="innerAnim">
        <slot />
      </div>
    </div>
    <span class="fx-expand__hint" aria-hidden="true"></span>
    <!-- 整卡可点，但操作体是真的 button：键盘 Tab + 回车/空格等价于点击 -->
    <button
      type="button"
      class="fx-expand__toggle"
      :aria-expanded="expanded"
      :aria-disabled="!canExpand"
      @click="toggle"
    ></button>
  </div>
</template>

<style scoped>
.fx-expand {
  position: relative;
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  transition-property: height, box-shadow;
  user-select: none;
}
.fx-expand--open {
  box-shadow: 0 8px 20px -8px rgb(0 0 0 / 0.18);
}
.fx-expand__summary {
  padding: 16px 18px;
}
.fx-expand__hint {
  position: absolute;
  left: 50%;
  bottom: 12px;
  width: 24px;
  height: 2px;
  transform: translateX(-50%);
  border-radius: 2px;
  background: var(--fx-accent, #e5482d);
  transition-property: width;
  transition-duration: inherit;
  transition-timing-function: inherit;
}
.fx-expand--open .fx-expand__hint {
  width: min(70%, 240px);
}
.fx-expand__detail {
  overflow: hidden;
  transition-property: height;
}
.fx-expand__inner {
  padding: 14px 18px 22px;
  border-top: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 60%, transparent);
  font-size: 14px;
  line-height: 1.7;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  opacity: 0;
  transform: translateY(var(--fx-reveal, 16px));
  transition-property: transform, opacity;
}
.fx-expand--open .fx-expand__inner {
  opacity: 1;
  transform: translateY(0);
}
.fx-expand__toggle {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: transparent;
  cursor: pointer;
}
.fx-expand--open .fx-expand__toggle {
  cursor: default;
}
.fx-expand__toggle:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -3px;
}
</style>
`;export{e as default};