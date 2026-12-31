var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 悬停时通道最大水平分离距离，单位 px */
    separation?: number
    /** 一次分开再合拢的总时长，单位 ms */
    duration?: number
    /** 两个通道相对强调色的色相偏移，单位 deg */
    hueSpread?: number
    /** 静止和合拢后的保持分离比例，范围 0 到 1 */
    restRatio?: number
  }>(),
  { separation: 8, duration: 620, hueSpread: 120, restRatio: 0.12 },
)

const root = ref<HTMLAnchorElement>()
let frame = 0
let phase: 'idle' | 'pulse' | 'leave' = 'idle'
let t0 = 0
let fromOff = 0
let curOff = 0

const easeOut = (t: number) => 1 - (1 - t) ** 3
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)

function restOffset() {
  return Math.max(0, props.separation) * Math.min(1, Math.max(0, props.restRatio))
}

// 长文字分离过头会重影到不可读，按文字宽度封个上限；空文字自然为 0
function maxOffset() {
  const w = root.value?.getBoundingClientRect().width ?? 0
  return w > 0 ? Math.min(props.separation, w * 0.15) : 0
}

function tick(now: number) {
  frame = 0
  if (phase === 'pulse') {
    const e = (now - t0) / Math.max(1, props.duration)
    const sep = maxOffset()
    if (e < 0.3) curOff = fromOff + (sep - fromOff) * easeOut(e / 0.3)
    else if (e < 1) curOff = sep + (restOffset() - sep) * easeInOut((e - 0.3) / 0.7)
    else {
      curOff = restOffset()
      phase = 'idle'
    }
  } else if (phase === 'leave') {
    const e = (now - t0) / 240
    if (e < 1) curOff = fromOff + (restOffset() - fromOff) * easeOut(e)
    else {
      curOff = restOffset()
      phase = 'idle'
    }
  }
  root.value?.style.setProperty('--fx-ca-off', \`\${curOff}px\`)
  // 悬停保持时停在 restRatio，不再循环占帧
  if (phase !== 'idle') frame = requestAnimationFrame(tick)
}

function start(next: 'pulse' | 'leave') {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // 从当前偏移接着走，快速反复悬停不跳变
  fromOff = curOff
  t0 = performance.now()
  phase = next
  if (!frame) frame = requestAnimationFrame(tick)
}

// 强调色和文字色明暗太接近时，通道副本会把字发糊，降低透明度保主体文字清楚
function adjustAlpha(el: HTMLElement) {
  const lum = (hex: string) => {
    const n = parseInt(hex, 16)
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255
      return s <= 0.04 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!
  }
  const cs = getComputedStyle(el)
  const accent = cs.getPropertyValue('--fx-accent').trim().replace('#', '')
  const ink = cs.getPropertyValue('--fx-ink').trim().replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(accent) || !/^[0-9a-f]{6}$/i.test(ink)) return
  const hi = Math.max(lum(accent), lum(ink))
  const lo = Math.min(lum(accent), lum(ink))
  if ((hi + 0.05) / (lo + 0.05) < 1.6) el.style.setProperty('--fx-ca-alpha', '0.25')
}

onMounted(() => {
  const el = root.value
  if (!el) return
  adjustAlpha(el)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  curOff = restOffset()
  el.style.setProperty('--fx-ca-off', \`\${curOff}px\`)
})

onBeforeUnmount(() => cancelAnimationFrame(frame))
<\/script>

<template>
  <a
    ref="root"
    class="fx-ca"
    :style="{ '--fx-ca-hue': \`\${hueSpread}deg\` }"
    @pointerenter="start('pulse')"
    @pointerleave="start('leave')"
  >
    <!-- 通道副本走装饰，读屏只读基线文字一份 -->
    <span class="fx-ca__ch fx-ca__ch--left" aria-hidden="true"><slot /></span>
    <span class="fx-ca__ch fx-ca__ch--right" aria-hidden="true"><slot /></span>
    <span class="fx-ca__base"><slot /></span>
  </a>
</template>

<style scoped>
.fx-ca {
  position: relative;
  display: inline-block;
  color: var(--fx-ink, #16181d);
  text-decoration: none;
  cursor: pointer;
}
.fx-ca__base {
  position: relative;
}
.fx-ca__ch {
  position: absolute;
  inset: 0;
  opacity: var(--fx-ca-alpha, 0.5);
  pointer-events: none;
}
.fx-ca__ch--left {
  color: oklch(from var(--fx-accent, #e5482d) l c calc(h - var(--fx-ca-hue, 120deg)));
  transform: translateX(calc(-1 * var(--fx-ca-off, 0px)));
}
.fx-ca__ch--right {
  color: oklch(from var(--fx-accent, #e5482d) l c calc(h + var(--fx-ca-hue, 120deg)));
  transform: translateX(var(--fx-ca-off, 0px));
}
.fx-ca:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  /* JS 侧已不起帧循环，这里把静止错位也抹平，只留普通文字 */
  .fx-ca__ch {
    transform: none;
  }
}
</style>
`;export{e as default};