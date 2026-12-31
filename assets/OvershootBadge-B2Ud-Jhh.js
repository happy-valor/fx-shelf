var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 当前徽标数字 */
    value?: number
    /** 最大显示数字，超过后显示 max+ */
    max?: number
    /** 徽标过冲与回弹总时长，单位毫秒 */
    duration?: number
    /** 数字增加时徽标放大的峰值比例 */
    overshoot?: number
    /** 数字为 0 时是否仍然显示徽标 */
    showZero?: boolean
  }>(),
  { value: 0, max: 99, duration: 420, overshoot: 1.18, showZero: false },
)

// max 小于 1 会把所有数字都吞掉，按 1 兜底
const cap = computed(() => Math.max(1, Math.trunc(props.max)))
const display = computed(() => (props.value > cap.value ? \`\${cap.value}+\` : String(props.value)))
const shown = computed(() => props.value !== 0 || props.showZero)

const root = ref<HTMLSpanElement>()
const inner = ref<HTMLSpanElement>()
const visible = ref(shown.value)
const down = ref(false)
let reduceMotion = false
let scaleAnim: Animation | null = null
let hideAnim: Animation | null = null
let prevValue = props.value

const REST_SHADOW = '0 0 0 0 color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent)'
const SPREAD_SHADOW = '0 0 6px 0 color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent)'
const BOUNCE = 'cubic-bezier(0.34, 1.56, 0.64, 1)'
const EASE_OUT = 'cubic-bezier(0.22, 0.61, 0.36, 1)'

onMounted(() => {
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

// 连续点击时从当前 scale 接着弹，而不是跳回 1 重来
function currentScale(el: HTMLElement) {
  const t = getComputedStyle(el).transform
  return t === 'none' ? 1 : new DOMMatrixReadOnly(t).a
}

watch(
  [display, shown],
  async ([, s], old) => {
    const el = root.value
    if (!el) return
    if (reduceMotion) {
      visible.value = s
      return
    }
    down.value = props.value < prevValue
    prevValue = props.value
    const wasShown = old ? old[1] : s
    if (!s) {
      scaleAnim?.cancel()
      hideAnim?.cancel()
      hideAnim = el.animate(
        [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.8)', opacity: 0 }],
        { duration: 220, easing: EASE_OUT, fill: 'forwards' },
      )
      hideAnim.onfinish = () => {
        visible.value = false
        hideAnim?.cancel()
        hideAnim = null
      }
      return
    }
    if (!wasShown) {
      hideAnim?.cancel()
      visible.value = true
      await nextTick()
      scaleAnim = el.animate(
        [{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: props.duration, easing: BOUNCE },
      )
      return
    }
    // 文本换行前先把徽标钉在当前宽度，换完再量新宽度，宽度就不会瞬移
    const w0 = el.offsetWidth
    el.style.width = \`\${w0}px\`
    await nextTick()
    const cs = getComputedStyle(el)
    const w1 =
      (inner.value?.offsetWidth ?? 0) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
    const shrink = down.value
    const from = currentScale(el)
    scaleAnim?.cancel()
    const mid = shrink
      ? { offset: 0.45, width: \`\${w1}px\`, transform: 'scale(0.94)', easing: BOUNCE }
      : {
          offset: 0.45,
          width: \`\${w1 + 8}px\`,
          transform: \`scale(\${props.overshoot})\`,
          boxShadow: SPREAD_SHADOW,
          easing: BOUNCE,
        }
    const a = el.animate(
      [
        { width: \`\${w0}px\`, transform: \`scale(\${from})\`, boxShadow: REST_SHADOW, easing: EASE_OUT },
        mid,
        { width: \`\${w1}px\`, transform: 'scale(1)', boxShadow: REST_SHADOW },
      ],
      { duration: shrink ? 260 : props.duration },
    )
    a.onfinish = () => {
      el.style.width = ''
    }
    scaleAnim = a
  },
)

onBeforeUnmount(() => {
  scaleAnim?.cancel()
  hideAnim?.cancel()
})
<\/script>

<template>
  <span v-show="visible" ref="root" class="fx-overshoot" role="status">
    <span ref="inner" class="fx-overshoot__slot">
      <Transition :name="down ? 'fx-ob-down' : 'fx-ob-up'">
        <span class="fx-overshoot__num" :key="display">{{ display }}</span>
      </Transition>
    </span>
  </span>
</template>

<style scoped>
.fx-overshoot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent);
}
.fx-overshoot__slot {
  position: relative;
  display: inline-flex;
}
.fx-overshoot__num {
  display: inline-block;
}
.fx-ob-up-enter-active,
.fx-ob-up-leave-active,
.fx-ob-down-enter-active,
.fx-ob-down-leave-active {
  transition-property: transform, opacity;
  transition-duration: 180ms;
  transition-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
}
.fx-ob-up-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.fx-ob-up-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
.fx-ob-down-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}
.fx-ob-down-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
/* 旧数字挪成绝对定位，跟新数字叠在同一个槽位里换班，徽标宽度只跟着新数字走 */
.fx-ob-up-leave-active,
.fx-ob-down-leave-active {
  position: absolute;
  inset: 0;
  text-align: center;
}
@media (prefers-reduced-motion: reduce) {
  .fx-ob-up-enter-active,
  .fx-ob-up-leave-active,
  .fx-ob-down-enter-active,
  .fx-ob-down-leave-active {
    transition: none;
  }
}
</style>
`;export{e as default};