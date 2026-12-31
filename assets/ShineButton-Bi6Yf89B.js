var e=`<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 一次斜光划过按钮的时长，单位毫秒 */
    shineDuration?: number
    /** 高光带倾斜角度，正值表示从左下向右上划过 */
    shineAngle?: number
    /** 高光带宽度占按钮宽度的百分比 */
    shineWidth?: number
    /** 高光带划过过程中的峰值透明度 */
    shineOpacity?: number
  }>(),
  { shineDuration: 700, shineAngle: 20, shineWidth: 28, shineOpacity: 0.55 },
)

const root = ref<HTMLButtonElement>()
const band = ref<HTMLSpanElement>()
let playing = false
let fadeFrame = 0

function onEnter(e: PointerEvent) {
  const btn = root.value, strip = band.value
  // 触屏没有稳定 hover；禁用按钮不播；减弱动态只留静态按钮
  if (!btn || !strip || btn.disabled || e.pointerType === 'touch') return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const w = btn.offsetWidth, h = btn.offsetHeight
  const stripW = (w * Math.max(0, props.shineWidth)) / 100
  // 中心横移 1.4 倍按钮宽、纵移 0.6 倍按钮高；端点各再让出半个带宽，保证起点终点完全在边界外
  strip.style.setProperty('--fx-shine-sx', \`\${-(w * 0.7 + stripW / 2)}px\`)
  strip.style.setProperty('--fx-shine-ex', \`\${w * 0.7 + stripW / 2}px\`)
  strip.style.setProperty('--fx-shine-sy', \`\${h * 0.3}px\`)
  strip.style.setProperty('--fx-shine-ey', \`\${-h * 0.3}px\`)
  strip.style.setProperty('--fx-shine-w', \`\${stripW}px\`)
  strip.style.setProperty('--fx-shine-a', \`\${props.shineAngle}deg\`)
  strip.style.setProperty('--fx-shine-peak', String(Math.max(0, Math.min(1, props.shineOpacity))))
  strip.style.setProperty('--fx-shine-dur', \`\${Math.max(0, props.shineDuration)}ms\`)

  // 快速反复悬停：撤掉动画、强制回流再加回，新扫光直接覆盖旧扫光，不叠加也不残留
  strip.style.opacity = ''
  strip.classList.remove('fx-shine__band--sweep')
  void strip.offsetWidth
  strip.classList.add('fx-shine__band--sweep')
  playing = true
}

function onLeave() {
  const strip = band.value
  if (!playing || !strip) return
  playing = false
  // 把动画当前的透明度钉成内联值，撤掉动画后靠基础样式的 transition 淡到 0
  strip.style.opacity = getComputedStyle(strip).opacity
  strip.classList.remove('fx-shine__band--sweep')
  cancelAnimationFrame(fadeFrame)
  fadeFrame = requestAnimationFrame(() => {
    strip.style.opacity = '0'
  })
}

function onSweepEnd() {
  playing = false
}

onBeforeUnmount(() => cancelAnimationFrame(fadeFrame))
<\/script>

<template>
  <button
    ref="root"
    type="button"
    class="fx-shine__btn"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
  >
    <span ref="band" class="fx-shine__band" aria-hidden="true" @animationend="onSweepEnd"></span>
    <span class="fx-shine__label"><slot /></span>
  </button>
</template>

<style scoped>
.fx-shine__btn {
  position: relative;
  overflow: hidden;
  padding: 16px 36px;
  border: 0;
  border-radius: 12px;
  background: var(--fx-ink, #16181d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.fx-shine__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.fx-shine__btn:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-shine__label {
  position: relative;
}
.fx-shine__band {
  position: absolute;
  left: 50%;
  /* 带子上下各伸出按钮一倍高，旋转后依然盖满按钮，多余部分被按钮圆角裁剪 */
  top: -100%;
  width: var(--fx-shine-w, 28%);
  height: 300%;
  margin-left: calc(var(--fx-shine-w, 28%) / -2);
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--fx-surface, #fff) 90%, var(--fx-ink, #16181d)),
    transparent
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 160ms ease-out;
}
.fx-shine__band--sweep {
  animation: fx-shine-sweep var(--fx-shine-dur, 700ms) cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes fx-shine-sweep {
  0% {
    opacity: 0;
    transform: translate3d(var(--fx-shine-sx, 0), var(--fx-shine-sy, 0), 0) rotate(var(--fx-shine-a, 20deg));
  }
  45% {
    opacity: var(--fx-shine-peak, 0.55);
  }
  85% {
    opacity: var(--fx-shine-peak, 0.55);
  }
  100% {
    opacity: 0;
    transform: translate3d(var(--fx-shine-ex, 0), var(--fx-shine-ey, 0), 0) rotate(var(--fx-shine-a, 20deg));
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-shine__band {
    display: none;
  }
}
</style>
`;export{e as default};