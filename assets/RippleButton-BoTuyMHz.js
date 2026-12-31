var e=`<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 水波从点击位置扩散到按钮边缘并淡出的总时长，单位毫秒 */
    duration?: number
    /** 水波刚出现时的最大不透明度，建议 0.1 到 0.6 */
    maxOpacity?: number
    /** 水波环的线宽，单位 px；设为 0 时变成实心水波 */
    ringWidth?: number
    /** 水波用主题强调色、文字色还是线条色 */
    colorMode?: 'accent' | 'text' | 'line'
  }>(),
  { duration: 420, maxOpacity: 0.32, ringWidth: 2, colorMode: 'accent' },
)

// 减弱动态时改成中心淡入淡出，时长固定，不走 duration
const REDUCED_DUR = 120
const MAX_WAVES = 3 // 同时最多 3 圈，再多就看不清主次
const OUT_DUR = 160 // 被挤掉的旧水波提前淡出用的时间

type Wave = { id: number; x: number; y: number; end: number; dur: number; out: boolean; outFrom: number; born: number }

const root = ref<HTMLButtonElement>()
const waves = ref<Wave[]>([])
const timers = new Set<number>()
let seq = 0

function remove(wave: Wave) {
  const i = waves.value.indexOf(wave)
  if (i >= 0) waves.value.splice(i, 1)
}

function later(fn: () => void, ms: number) {
  const t = window.setTimeout(() => {
    timers.delete(t)
    fn()
  }, ms)
  timers.add(t)
}

// 数量超了：最旧一圈从它当前的大致不透明度直接收尾，不重新变亮
function retire(wave: Wave) {
  if (wave.out) return
  const elapsed = performance.now() - wave.born
  wave.outFrom = Math.max(0, 1 - elapsed / wave.dur) * props.maxOpacity
  wave.out = true
  later(() => remove(wave), OUT_DUR)
}

function spawn(px: number, py: number) {
  const el = root.value
  if (!el) return
  const w = el.offsetWidth
  const h = el.offsetHeight
  // 键盘 Enter/Space 触发的 click 坐标全是 0，这种情况从按钮中心扩散
  const fromKeyboard = px === 0 && py === 0
  const x = fromKeyboard ? w / 2 : px
  const y = fromKeyboard ? h / 2 : py
  // 覆盖半径取到四角最远的一个，水波扩完刚好盖住按钮，overflow hidden 裁掉外面
  const end = Math.max(
    Math.hypot(x, y),
    Math.hypot(w - x, y),
    Math.hypot(x, h - y),
    Math.hypot(w - x, h - y),
  )
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const wave: Wave = {
    id: ++seq,
    x,
    y,
    end,
    dur: reduced ? REDUCED_DUR : Math.max(props.duration, 1),
    out: false,
    outFrom: 0,
    born: performance.now(),
  }
  waves.value.push(wave)
  // retire 只标记，真正移除在它的定时器里，所以这里不能一直盯着同一圈
  while (waves.value.length > MAX_WAVES) {
    const oldest = waves.value[0]!
    if (oldest.out) remove(oldest)
    else {
      retire(oldest)
      break
    }
  }
  later(() => remove(wave), wave.dur + 60)
}

function onClick(e: MouseEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  spawn(e.clientX - r.left, e.clientY - r.top)
}

onBeforeUnmount(() => {
  for (const t of timers) window.clearTimeout(t)
  timers.clear()
})
<\/script>

<template>
  <!-- 禁用态靠原生 button disabled：click 根本不触发，自然没有波纹 -->
  <button
    ref="root"
    type="button"
    class="fx-ripple"
    :class="[\`fx-ripple--\${colorMode}\`, { 'fx-ripple--solid': ringWidth <= 0 }]"
    :style="{ '--fx-ripple-w': \`\${ringWidth}px\` }"
    @click="onClick"
  >
    <span
      v-for="wave in waves"
      :key="wave.id"
      class="fx-ripple__wave"
      :class="{ 'fx-ripple__wave--out': wave.out }"
      :style="{
        '--fx-ripple-x': \`\${wave.x}px\`,
        '--fx-ripple-y': \`\${wave.y}px\`,
        '--fx-ripple-end': \`\${wave.end}px\`,
        '--fx-ripple-dur': \`\${wave.dur}ms\`,
        '--fx-ripple-max': \`\${maxOpacity}\`,
        '--fx-ripple-outfrom': \`\${wave.outFrom}\`,
      }"
      aria-hidden="true"
    />
    <span class="fx-ripple__label"><slot /></span>
  </button>
</template>

<style scoped>
/* 注册半径才能用 keyframes 平滑插值；环宽靠固定 border 保持恒定，不随缩放变粗 */
@property --fx-ripple-r {
  syntax: '<length>';
  inherits: false;
  initial-value: 2px;
}
.fx-ripple {
  --fx-ripple-c: var(--fx-accent, #e5482d);
  position: relative;
  overflow: hidden;
  padding: 14px 28px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.fx-ripple--text {
  --fx-ripple-c: var(--fx-ink, #16181d);
}
.fx-ripple--line {
  --fx-ripple-c: var(--fx-line, #d9dce1);
}
.fx-ripple:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--fx-ink, #16181d) 40%, var(--fx-line, #d9dce1));
}
.fx-ripple:active:not(:disabled) {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
}
.fx-ripple:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-ripple:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
/* 文字排在水波之上：定位元素按 DOM 顺序绘制，标签放到波纹后面 */
.fx-ripple__label {
  position: relative;
}
.fx-ripple__wave {
  position: absolute;
  left: var(--fx-ripple-x);
  top: var(--fx-ripple-y);
  width: calc(var(--fx-ripple-r) * 2);
  height: calc(var(--fx-ripple-r) * 2);
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border-style: solid;
  border-width: var(--fx-ripple-w);
  border-color: var(--fx-ripple-c);
  background: transparent;
  opacity: 0;
  pointer-events: none;
  animation:
    fx-ripple-grow var(--fx-ripple-dur) cubic-bezier(0.22, 0.61, 0.36, 1) both,
    fx-ripple-fade var(--fx-ripple-dur) ease-out both;
}
.fx-ripple--solid .fx-ripple__wave {
  border-width: 0;
  background: var(--fx-ripple-c);
}
.fx-ripple__wave--out {
  animation:
    fx-ripple-grow var(--fx-ripple-dur) cubic-bezier(0.22, 0.61, 0.36, 1) both,
    fx-ripple-out 160ms ease-out both;
}
@keyframes fx-ripple-grow {
  from {
    --fx-ripple-r: 2px;
  }
  to {
    --fx-ripple-r: var(--fx-ripple-end);
  }
}
@keyframes fx-ripple-fade {
  from {
    opacity: var(--fx-ripple-max);
  }
  to {
    opacity: 0;
  }
}
@keyframes fx-ripple-out {
  from {
    opacity: var(--fx-ripple-outfrom);
  }
  to {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  /* 不再扩散：整块水波定在覆盖半径上，只做约 120ms 的中心淡入淡出 */
  .fx-ripple__wave {
    --fx-ripple-r: var(--fx-ripple-end);
    border-width: 0;
    background: var(--fx-ripple-c);
    animation: fx-ripple-dim var(--fx-ripple-dur) ease-in-out both;
  }
}
@keyframes fx-ripple-dim {
  from {
    opacity: 0;
  }
  50% {
    opacity: var(--fx-ripple-max);
  }
  to {
    opacity: 0;
  }
}
</style>
`;export{e as default};