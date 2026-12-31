var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 一次点击生成的纸屑数量 */
    particleCount?: number
    /** 纸屑初始散开的总角度，单位度 */
    spread?: number
    /** 纸屑从按钮上缘到最终落点的竖直距离，单位 px */
    fallDistance?: number
    /** 单片纸屑从喷出到淡出移除的总时长，单位 ms */
    duration?: number
    /** 彩色纸屑相对强调色允许的最大色相偏移，单位度 */
    hueSpread?: number
    /** 禁用按钮，点击不生成纸屑 */
    disabled?: boolean
  }>(),
  { particleCount: 18, spread: 70, fallDistance: 88, duration: 950, hueSpread: 24, disabled: false },
)

const root = ref<HTMLSpanElement>()
const btn = ref<HTMLButtonElement>()

const MAX_BITS = 48
type Bit = { el: HTMLElement; anim: Animation }
const bits: Bit[] = []
let reduceQ: MediaQueryList

function removeBit(bit: Bit) {
  const i = bits.indexOf(bit)
  if (i >= 0) bits.splice(i, 1)
  bit.el.remove()
}

function burst() {
  const wrap = root.value, button = btn.value
  if (!wrap || !button || props.disabled || props.particleCount <= 0) return
  const reduced = reduceQ?.matches ?? false
  const wr = wrap.getBoundingClientRect()
  const br = button.getBoundingClientRect()
  // 沿按钮上缘的 70% 分布；按钮很窄时兜底 24px，从中心散开
  const half = Math.max(24, br.width * 0.7) / 2
  const count = reduced ? 4 : Math.round(props.particleCount)
  // 过短的时长纸屑一闪而过，按 300ms 处理
  const dur = reduced ? 450 : Math.max(300, props.duration)
  const fall = props.fallDistance
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span')
    el.setAttribute('aria-hidden', 'true')
    // 颜色写成 var()/oklch(from var())，主题切换时纸屑实时跟随
    const roll = Math.random()
    if (roll < 0.6) {
      const off = (Math.random() * 2 - 1) * props.hueSpread
      el.style.background = \`oklch(from var(--fx-accent, #e5482d) l c calc(h \${off < 0 ? '-' : '+'} \${Math.abs(off)}))\`
    } else {
      el.style.background = roll < 0.8 ? 'var(--fx-ink, #16181d)' : 'var(--fx-line, #d9dce1)'
    }
    el.style.position = 'absolute'
    el.style.width = \`\${5 + Math.random() * 2}px\`
    el.style.height = \`\${2 + Math.random() * 2}px\`
    el.style.left = \`\${br.left - wr.left + br.width / 2 + (Math.random() * 2 - 1) * half}px\`
    el.style.top = \`\${br.top - wr.top}px\`
    wrap.appendChild(el)

    // 初始方向以正上方为中心，落在 ±spread/2 内；sin 只决定往左偏还是往右偏
    const theta = (((Math.random() * 2 - 1) * props.spread) / 2) * (Math.PI / 180)
    const x1 = 0.55 * fall * Math.sin(theta)
    const x2 = 0.85 * fall * Math.sin(theta)
    const endRot = 360 + Math.random() * 360
    const keyframes = reduced
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { opacity: 1, transform: 'translate(0, 0) rotate(0deg)', easing: 'cubic-bezier(0.16, 0.84, 0.44, 1)' },
          { offset: 0.22, opacity: 1, transform: \`translate(\${x1}px, \${-0.35 * fall}px) rotate(180deg)\`, easing: 'cubic-bezier(0.36, 0, 0.66, 1)' },
          { offset: 0.45, opacity: 1, transform: \`translate(\${x1 + (x2 - x1) * 0.3 + 3}px, \${-0.35 * fall + 1.35 * fall * 0.3}px) rotate(\${180 + (endRot - 180) * 0.3}deg)\` },
          { offset: 0.7, opacity: 1, transform: \`translate(\${x1 + (x2 - x1) * 0.62 - 3}px, \${-0.35 * fall + 1.35 * fall * 0.62}px) rotate(\${180 + (endRot - 180) * 0.68}deg)\` },
          { offset: 1, opacity: 0, transform: \`translate(\${x2}px, \${fall}px) rotate(\${endRot}deg)\` },
        ]
    const bit: Bit = { el, anim: el.animate(keyframes, { duration: dur, fill: 'forwards' }) }
    bit.anim.onfinish = () => removeBit(bit)
    bits.push(bit)
  }
  // 同屏限流，超上限时请走最早的，避免连点卡顿
  while (bits.length > MAX_BITS) removeBit(bits[0])
}

onMounted(() => {
  reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)')
})

onBeforeUnmount(() => {
  for (const bit of bits.splice(0)) {
    bit.anim.cancel()
    bit.el.remove()
  }
})
<\/script>

<template>
  <span ref="root" class="fx-confetti">
    <button ref="btn" type="button" class="fx-confetti__btn" :disabled="disabled" @click="burst">
      <slot>完成</slot>
    </button>
    <!-- 静态提示：让按钮在没点击时也带一点庆祝的暗示 -->
    <span class="fx-confetti__hint fx-confetti__hint--accent" aria-hidden="true"></span>
    <span class="fx-confetti__hint fx-confetti__hint--line" aria-hidden="true"></span>
  </span>
</template>

<style scoped>
.fx-confetti {
  position: relative;
  display: inline-block;
  overflow: visible;
}
.fx-confetti__btn {
  padding: 18px 56px;
  border: 0;
  border-radius: 12px;
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-size: 22px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.15s ease;
}
.fx-confetti__btn:hover {
  background: color-mix(in oklab, var(--fx-accent, #e5482d) 88%, var(--fx-ink, #16181d));
}
.fx-confetti__btn:active {
  transform: translateY(1px);
}
.fx-confetti__btn:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-confetti__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.fx-confetti__hint {
  position: absolute;
  width: 4px;
  height: 2px;
}
.fx-confetti__hint--accent {
  top: -4px;
  right: 10px;
  background: var(--fx-accent, #e5482d);
}
.fx-confetti__hint--line {
  top: -8px;
  right: 18px;
  background: var(--fx-line, #d9dce1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-confetti__btn {
    transform: none;
    transition: none;
  }
}
</style>
`;export{e as default};