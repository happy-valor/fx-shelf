var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 显示格式；mm:ss 只显示分和秒 */
    format?: 'hh:mm:ss' | 'hh:mm' | 'mm:ss'
    /** 走时间隔（毫秒），秒位每隔跳一格 */
    tickMs?: number
    /** 单次翻页动画总时长（毫秒） */
    flipDuration?: number
    /** 是否显示冒号，冒号随走时轻微闪烁 */
    showColon?: boolean
    /** 是否暂停走时，暂停后停在当前数字 */
    paused?: boolean
  }>(),
  { format: 'hh:mm:ss', tickMs: 1000, flipDuration: 360, showColon: true, paused: false },
)

// cur 当前数字、old 翻页前的数字、anim 非 0 表示正在翻页（兼作重挂翻片的 key）、timer 收尾用
interface Cell { cur: string; old: string; anim: number; timer: number }

const cells = ref<Cell[]>([])
const colonTick = ref(0)
let secs = secondsOfDay(new Date())
let clock = 0
let flipSeq = 0
let reduceMq: MediaQueryList | undefined

function secondsOfDay(d: Date) {
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()
}

function timeChars() {
  const pad = (n: number) => String(n).padStart(2, '0')
  const h = pad(Math.floor(secs / 3600) % 24)
  const m = pad(Math.floor(secs / 60) % 60)
  const s = pad(secs % 60)
  const str = props.format === 'hh:mm' ? \`\${h}:\${m}\` : props.format === 'mm:ss' ? \`\${m}:\${s}\` : \`\${h}:\${m}:\${s}\`
  return [...str]
}

function build() {
  for (const c of cells.value) window.clearTimeout(c.timer)
  cells.value = timeChars().map((ch) => ({ cur: ch, old: ch, anim: 0, timer: 0 }))
}

function apply() {
  const chars = timeChars()
  if (chars.length !== cells.value.length) return build()
  const still = reduceMq?.matches ?? false
  chars.forEach((ch, i) => {
    const c = cells.value[i]!
    if (ch === ':' || ch === c.cur) return
    c.old = c.cur
    c.cur = ch
    if (still) return
    // 变化比动画快时直接重挂翻片，从当前数字开始新翻页，不堆积
    window.clearTimeout(c.timer)
    c.anim = ++flipSeq
    c.timer = window.setTimeout(() => (c.anim = 0), props.flipDuration)
  })
  if (props.showColon && !still) colonTick.value++
}

function start() {
  window.clearInterval(clock)
  clock = 0
  // 减弱动态时整组停住不自动走：只换数字的话画面仍在变
  if (props.paused || reduceMq?.matches) return
  clock = window.setInterval(() => {
    secs = (secs + 1) % 86400
    apply()
  }, Math.max(1, props.tickMs))
}

onMounted(() => {
  reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)')
  start()
})
watch(() => [props.tickMs, props.paused], start)
watch(() => props.format, build)
onBeforeUnmount(() => {
  window.clearInterval(clock)
  for (const c of cells.value) window.clearTimeout(c.timer)
})

const ariaText = computed(() => cells.value.map((c) => c.cur).join(''))
const topStyle = computed(() => ({ animationDuration: \`\${props.flipDuration * 0.45}ms\` }))
const bottomStyle = computed(() => ({
  animationDuration: \`\${props.flipDuration * 0.45}ms\`,
  animationDelay: \`\${props.flipDuration * 0.1}ms\`,
}))
const colonStyle = computed(() => ({ animationDuration: \`\${Math.min(props.tickMs, 300)}ms\` }))

build()
<\/script>

<template>
  <div class="fx-flip" role="timer" :aria-label="ariaText">
    <template v-for="(c, i) in cells" :key="i">
      <span v-if="c.cur === ':' && showColon" class="fx-flip__colon" aria-hidden="true">
        <span class="fx-flip__colon-mark" :key="colonTick" :style="colonStyle">:</span>
      </span>
      <span v-else-if="c.cur !== ':'" class="fx-flip__cell" aria-hidden="true">
        <!-- 静止层：上片已换成新数字，下片翻页中还留着旧数字 -->
        <span class="fx-flip__layer fx-flip__layer--top"><i class="fx-flip__num">{{ c.cur }}</i></span>
        <span class="fx-flip__layer fx-flip__layer--bottom">
          <i class="fx-flip__num">{{ c.anim ? c.old : c.cur }}</i>
        </span>
        <span
          v-if="c.anim"
          :key="\`t\${c.anim}\`"
          class="fx-flip__layer fx-flip__layer--top fx-flip__flap fx-flip__flap--top"
          :style="topStyle"
        >
          <i class="fx-flip__num">{{ c.old }}</i>
        </span>
        <span
          v-if="c.anim"
          :key="\`b\${c.anim}\`"
          class="fx-flip__layer fx-flip__layer--bottom fx-flip__flap fx-flip__flap--bottom"
          :style="bottomStyle"
        >
          <i class="fx-flip__num">{{ c.cur }}</i>
        </span>
      </span>
    </template>
  </div>
</template>

<style scoped>
.fx-flip {
  --fx-flip-bg: color-mix(in srgb, var(--fx-ink, #16181d) 10%, var(--fx-surface, #fff)); /* 牌面要比底色亮一点，才看得出是牌 */
  display: inline-flex;
  align-items: center;
  gap: 0.16em;
  color: var(--fx-ink, #16181d);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.fx-flip__cell {
  position: relative;
  width: 0.8em;
  height: 1.16em;
  border-radius: 0.09em;
  perspective: 3em;
  box-shadow:
    0 0.08em 0.18em rgb(0 0 0 / 0.14),
    inset 0 0 0 1px color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent);
}
.fx-flip__cell::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: var(--fx-surface, #fff);
  z-index: 4;
}
.fx-flip__layer {
  position: absolute;
  left: 0;
  right: 0;
  height: 50%;
  overflow: hidden;
  background: var(--fx-flip-bg);
}
.fx-flip__layer--top {
  top: 0;
  border-radius: 0.09em 0.09em 0 0;
}
.fx-flip__layer--bottom {
  bottom: 0;
  border-radius: 0 0 0.09em 0.09em;
}
.fx-flip__num {
  position: absolute;
  left: 0;
  right: 0;
  height: 200%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-style: normal;
}
.fx-flip__layer--top .fx-flip__num {
  top: 0;
}
.fx-flip__layer--bottom .fx-flip__num {
  bottom: 0;
}
.fx-flip__flap {
  z-index: 2;
}
.fx-flip__flap--top {
  transform-origin: center bottom;
  /* 翻落时越往下越暗，做出阴影 */
  background: linear-gradient(to bottom, var(--fx-flip-bg), color-mix(in srgb, var(--fx-flip-bg) 82%, var(--fx-ink, #16181d)));
  animation-name: fx-flip-fold-down;
  animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  animation-fill-mode: forwards;
}
.fx-flip__flap--bottom {
  transform-origin: center top;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--fx-flip-bg) 88%, var(--fx-ink, #16181d)),
    var(--fx-flip-bg)
  );
  animation-name: fx-flip-fold-up;
  animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
  animation-fill-mode: both;
}
@keyframes fx-flip-fold-down {
  from {
    transform: rotateX(0deg);
  }
  to {
    transform: rotateX(90deg);
  }
}
@keyframes fx-flip-fold-up {
  from {
    transform: rotateX(-90deg);
  }
  to {
    transform: rotateX(0deg);
  }
}
.fx-flip__colon {
  display: inline-flex;
  min-width: 0.24em;
  justify-content: center;
  font-size: 0.95em;
}
.fx-flip__colon-mark {
  display: inline-block;
  animation-name: fx-flip-colon;
  animation-timing-function: ease-in-out;
}
@keyframes fx-flip-colon {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-flip__flap,
  .fx-flip__colon-mark {
    animation: none;
  }
}
</style>
`;export{e as default};