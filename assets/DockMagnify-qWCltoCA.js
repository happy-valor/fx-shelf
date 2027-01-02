var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 指针正下方图标的最大放大倍数 */
    maxScale?: number
    /** 影响半径，决定邻近图标跟着变小的范围 */
    influenceRadius?: number
    /** 图标默认边长 */
    baseSize?: number
    /** 图标默认间距 */
    gap?: number
  }>(),
  { maxScale: 1.8, influenceRadius: 120, baseSize: 48, gap: 12 },
)

const items = [
  { key: 'home', label: '首页' },
  { key: 'search', label: '搜索' },
  { key: 'message', label: '消息' },
  { key: 'settings', label: '设置' },
]

const root = ref<HTMLDivElement>()
const itemEls: HTMLElement[] = []
const iconEls: HTMLElement[] = []
const settling = ref(false)
const activeIndex = ref(-1)

let reduced = false
let raf = 0
let last = 0
let pointerX: number | null = null
let holdUntil = 0
const scales = items.map(() => 1)

function apply() {
  for (let i = 0; i < items.length; i++) {
    itemEls[i]!.style.width = \`\${props.baseSize * scales[i]}px\`
    iconEls[i]!.style.transform = \`scale(\${scales[i]})\`
  }
}

function release() {
  // 离开后交给 CSS 的 240ms 回位曲线，不再逐帧插值，避免快速离开时抖动
  pointerX = null
  holdUntil = 0
  cancelAnimationFrame(raf)
  raf = 0
  settling.value = true
  scales.fill(1)
  apply()
  activeIndex.value = -1
}

function frame(t: number) {
  const dt = Math.min(50, t - last)
  last = t
  if (pointerX === null) return
  const avail = root.value?.clientWidth ?? 0
  const natural = props.baseSize * items.length + props.gap * (items.length - 1)
  // 容器不够宽时先压低放大倍数和半径，保证停靠栏不溢出
  const maxS = Math.min(props.maxScale, 1 + Math.max(0, avail - natural) / (props.baseSize * 3))
  const radius = Math.min(props.influenceRadius, avail / 2)
  let best = -1
  let bestScale = 1.02
  for (let i = 0; i < items.length; i++) {
    const r = itemEls[i]!.getBoundingClientRect()
    const d = Math.abs(r.left + r.width / 2 - pointerX)
    const infl = 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, d / radius)))
    const target = 1 + (maxS - 1) * infl
    // 约 180ms 收敛的时间常数，快速划过时形成连续波浪
    scales[i] += (target - scales[i]) * (1 - Math.exp(-dt / 60))
    if (scales[i] > bestScale) {
      bestScale = scales[i]
      best = i
    }
  }
  activeIndex.value = best
  if (holdUntil && t >= holdUntil) {
    release()
    return
  }
  apply()
  raf = requestAnimationFrame(frame)
}

function startLoop() {
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
}

function onMove(e: PointerEvent) {
  if (reduced || e.pointerType === 'touch') return
  settling.value = false
  pointerX = e.clientX
  startLoop()
}

function onDown(i: number, e: PointerEvent) {
  if (reduced || e.pointerType !== 'touch') return
  // 触摸没有持续悬停，点一下以该图标为中心放大 300ms 再恢复
  const r = itemEls[i]!.getBoundingClientRect()
  holdUntil = performance.now() + 300
  settling.value = false
  pointerX = r.left + r.width / 2
  startLoop()
}

function onFocus(i: number) {
  if (reduced) return
  // 键盘聚焦走 CSS 过渡这条等价路径，不启动逐帧插值
  cancelAnimationFrame(raf)
  raf = 0
  pointerX = null
  settling.value = true
  scales.fill(1)
  scales[i] = props.maxScale
  apply()
  activeIndex.value = i
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  apply()
})

onBeforeUnmount(() => cancelAnimationFrame(raf))
<\/script>

<template>
  <!-- 感应区放在整行上，指针在停靠栏附近移动就能触发，不必精确压在图标上 -->
  <div ref="root" class="fx-dock" :class="{ 'is-settling': settling }" @pointermove="onMove" @pointerleave="release">
    <div class="fx-dock__bar" :style="{ gap: \`\${gap}px\`, height: \`\${baseSize * maxScale + 34}px\`, paddingBottom: '24px' }">
      <button v-for="(it, i) in items" :key="it.key" type="button" class="fx-dock__item" :ref="el => (itemEls[i] = el as HTMLElement)"
        :class="{ 'is-active': activeIndex === i }" :style="{ height: \`\${baseSize}px\` }" :aria-label="it.label"
        @pointerdown="onDown(i, $event)" @focus="onFocus(i)" @blur="release">
        <span class="fx-dock__icon" :class="\`is-\${it.key}\`" :ref="el => (iconEls[i] = el as HTMLElement)" aria-hidden="true"
          :style="{ width: \`\${baseSize}px\`, height: \`\${baseSize}px\`, fontSize: \`\${baseSize}px\` }"></span>
        <span class="fx-dock__label" :class="{ 'is-shown': activeIndex === i }" aria-hidden="true">{{ it.label }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.fx-dock {
  display: flex;
  justify-content: center;
  max-width: 100%;
}
.fx-dock__bar {
  display: inline-flex;
  align-items: flex-end;
  overflow-x: auto;
  padding: 10px 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.08);
}
.fx-dock__item {
  position: relative;
  flex-shrink: 0;
  width: 48px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent);
  cursor: pointer;
}
.fx-dock__item.is-active {
  color: var(--fx-accent, #e5482d);
}
.fx-dock__item:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-dock__icon {
  position: relative;
  display: block;
  margin: 0 auto;
  transform-origin: bottom center;
}
.fx-dock.is-settling .fx-dock__item {
  transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-dock.is-settling .fx-dock__icon {
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-dock__label {
  position: absolute;
  top: calc(100% + 5px);
  left: 50%;
  white-space: nowrap;
  font-size: 12px;
  opacity: 0;
  transform: translate(-50%, 4px);
  transition: opacity 0.12s ease-out, transform 0.12s ease-out;
}
.fx-dock__label.is-shown {
  opacity: 1;
  transform: translate(-50%, 0);
}
/* 图标用文字色 currentColor 绘制，1em = 图标边长，改 baseSize 时形状跟着走 */
.fx-dock__icon::before,
.fx-dock__icon::after {
  content: '';
  position: absolute;
}
.is-home::before { left: 21%; top: 20%; width: 58%; height: 58%; border: 0.05em solid currentColor; border-width: 0.05em 0 0 0.05em;
  border-radius: 0.06em 0 0; transform: rotate(45deg); }
.is-home::after { left: 20%; top: 46%; width: 60%; height: 42%; border: 0.05em solid currentColor; border-top: 0; border-radius: 0 0 0.08em 0.08em; }
.is-search::before { left: 8%; top: 8%; width: 62%; height: 62%; border: 0.05em solid currentColor; border-radius: 50%; }
.is-search::after { left: 62%; top: 64%; width: 32%; height: 0.07em; border-radius: 0.04em; background: currentColor;
  transform: rotate(45deg); transform-origin: 0 50%; }
.is-message::before { left: 6%; top: 12%; width: 88%; height: 62%; border: 0.05em solid currentColor; border-radius: 0.16em; }
.is-message::after { left: 22%; top: 68%; width: 18%; height: 18%; background: currentColor;
  clip-path: polygon(0 0, 100% 0, 0 100%); }
.is-settings::before { left: 6%; top: 16%; width: 88%; height: 72%;
  background: repeating-linear-gradient(to bottom, currentColor 0 0.05em, transparent 0.05em 0.32em); }
.is-settings::after { left: 18%; top: 13%; width: 0.16em; height: 0.16em; border-radius: 50%; background: currentColor;
  box-shadow: 0.46em 0.32em currentColor, 0.14em 0.64em currentColor; }
@media (prefers-reduced-motion: reduce) {
  .fx-dock__icon,
  .fx-dock__label,
  .fx-dock.is-settling .fx-dock__item,
  .fx-dock.is-settling .fx-dock__icon {
    transition: none;
  }
  .fx-dock__item:hover,
  .fx-dock__item:focus-visible {
    color: var(--fx-accent, #e5482d);
    outline: 2px solid var(--fx-accent, #e5482d);
    outline-offset: 2px;
  }
}
</style>
`;export{e as default};