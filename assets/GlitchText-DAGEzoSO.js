var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 水平切片数量，越多错位越碎，越少越明显 */
    sliceCount?: number
    /** 切片最大横向偏移像素数 */
    maxShift?: number
    /** 单次故障动画时长，单位毫秒 */
    duration?: number
    /** 持续悬停时重复故障的间隔，单位毫秒；设为 0 则只触发一次 */
    repeatInterval?: number
  }>(),
  { sliceCount: 5, maxShift: 8, duration: 240, repeatInterval: 900 },
)

const root = ref<HTMLSpanElement>()
const glitching = ref(false)
const run = ref(0)
const effShift = ref(8)
let reduced = false
let hovering = false
let timer: number | undefined

onMounted(() => {
  // 位移上限压到文字宽度的 10%，短文字不至于错开到读不出
  const el = root.value
  if (el) effShift.value = Math.min(props.maxShift, el.offsetWidth * 0.1)
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
})

const slices = computed(() => {
  const n = Math.max(1, Math.round(props.sliceCount))
  const shift = effShift.value
  return Array.from({ length: n }, (_, i) => {
    // 每片只显示自己那条横带，叠起来正好是一整块文字（多行也按整块切）
    const top = (i * 100) / n
    const bottom = 100 - ((i + 1) * 100) / n
    const torn = n >= 3 && i % 3 === 1 // 少量切片额外上下错开，像信号撕裂
    return {
      i,
      clip: \`inset(\${top}% 0% \${bottom}% 0%)\`,
      dx: \`\${(i % 2 ? 1 : -1) * shift}px\`,
      dy: torn ? \`\${(i % 4 ? 1 : -1) * (shift / 3)}px\` : '0px',
      acc: i % 2 ? 1 : 0,
      delay: \`\${(i * 37) % 41}ms\`,
    }
  })
})

function fire() {
  // 换 key 重建切片，动画从头播，不会叠加多份故障
  run.value++
  glitching.value = true
}

function onEnter(e: PointerEvent) {
  if (e.pointerType === 'touch' || reduced) return
  hovering = true
  fire()
  if (props.repeatInterval > 0) {
    timer = window.setInterval(() => {
      glitching.value = false
      // 隔一帧再重建切片，动画才会重头播
      requestAnimationFrame(() => hovering && fire())
    }, props.repeatInterval)
  }
}

function onLeave() {
  hovering = false
  if (timer !== undefined) window.clearInterval(timer)
  timer = undefined
  glitching.value = false
}

onBeforeUnmount(() => onLeave())
<\/script>

<template>
  <span
    ref="root"
    class="fx-glitch"
    :class="{ 'is-on': glitching }"
    :style="{ '--dur': \`\${duration}ms\` }"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
  >
    <span class="fx-glitch__sizer"><slot /></span>
    <span
      v-for="s in slices"
      :key="\`\${run}-\${s.i}\`"
      class="fx-glitch__slice"
      aria-hidden="true"
      :style="{ '--clip': s.clip, '--dx': s.dx, '--dy': s.dy, '--acc': s.acc, '--delay': s.delay }"
    >
      <span class="fx-glitch__body"><slot /></span>
      <span class="fx-glitch__acc"><slot /></span>
    </span>
  </span>
</template>

<style scoped>
.fx-glitch {
  position: relative;
  display: inline-block;
  color: var(--fx-ink, #16181d);
}
/* 撑开盒子用的一份透明文字，读屏也能读到它；切片是装饰，全部 aria-hidden */
.fx-glitch__sizer {
  color: transparent;
}
.fx-glitch__slice {
  position: absolute;
  inset: 0;
  clip-path: var(--clip);
}
.fx-glitch__body,
.fx-glitch__acc {
  position: absolute;
  inset: 0;
}
.fx-glitch__acc {
  color: var(--fx-accent, #e5482d);
  opacity: 0;
}
.fx-glitch.is-on .fx-glitch__slice {
  animation: fx-glitch-shift var(--dur) linear var(--delay) both;
}
.fx-glitch.is-on .fx-glitch__acc {
  animation: fx-glitch-tint var(--dur) linear var(--delay) both;
}
@keyframes fx-glitch-shift {
  0% {
    transform: translate(0, 0);
  }
  12% {
    transform: translate(var(--dx), var(--dy));
  }
  30% {
    transform: translate(calc(var(--dx) * -0.6), calc(var(--dy) * -0.6));
  }
  48% {
    transform: translate(calc(var(--dx) * 0.25), calc(var(--dy) * 0.25));
  }
  70% {
    transform: translate(calc(var(--dx) * 0.08), 0);
  }
  100% {
    transform: translate(0, 0);
  }
}
@keyframes fx-glitch-tint {
  0%,
  8% {
    opacity: 0;
  }
  12%,
  34% {
    opacity: var(--acc);
  }
  42%,
  100% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-glitch.is-on .fx-glitch__slice,
  .fx-glitch.is-on .fx-glitch__acc {
    animation: none;
  }
}
</style>
`;export{e as default};