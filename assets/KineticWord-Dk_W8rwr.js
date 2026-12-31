var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 轮流翻换的词列表 */
    words?: string[]
    /** 每次切换间隔毫秒数 */
    interval?: number
    /** 单次翻换动画时长毫秒数 */
    duration?: number
    /** 旧词翻出方向 */
    flipDirection?: 'up' | 'down'
  }>(),
  {
    words: () => ['订单', '用户', '收入', '活跃'],
    interval: 2200,
    duration: 520,
    flipDirection: 'up',
  },
)

const measure = ref<HTMLElement>()
const boxWidth = ref(0)
const cur = ref<{ text: string; key: number } | null>(null)
const out = ref<{ text: string; key: number } | null>(null)
let idx = 0
let seq = 0
let nextTimer = 0
let outTimer = 0
let reduced = false

function measureWidth() {
  const m = measure.value
  if (!m) return
  // 词块固定为最宽词的宽度，短词居中显示，切换时标题整体不抖
  let w = 0
  for (const el of m.querySelectorAll('span')) w = Math.max(w, (el as HTMLElement).offsetWidth)
  boxWidth.value = w
}

function stopLoop() {
  window.clearTimeout(nextTimer)
  nextTimer = 0
}

function step() {
  const list = props.words
  idx = (idx + 1) % list.length
  out.value = cur.value
  cur.value = { text: list[idx]!, key: ++seq }
  window.clearTimeout(outTimer)
  outTimer = window.setTimeout(() => (out.value = null), props.duration + 40)
  nextTimer = window.setTimeout(step, props.interval)
}

function restart() {
  stopLoop()
  window.clearTimeout(outTimer)
  idx = 0
  out.value = null
  cur.value = props.words.length ? { text: props.words[0]!, key: ++seq } : null
  // 第一次翻换比正常间隔早，标题刚出现就能看到它在换；之后按 interval 走
  if (!reduced && props.words.length > 1) nextTimer = window.setTimeout(step, Math.min(props.interval, 1000))
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  measureWidth()
  restart()
})

// 词表变了：立刻停掉当前动画，重新量宽并从第一个词开始
watch(
  () => props.words,
  async () => {
    await nextTick()
    measureWidth()
    restart()
  },
)

onBeforeUnmount(() => {
  window.clearTimeout(nextTimer)
  window.clearTimeout(outTimer)
})
<\/script>

<template>
  <span class="fx-kw" :class="\`fx-kw--\${flipDirection}\`">
    <span class="fx-kw__box" :style="{ width: \`\${boxWidth}px\`, '--fx-kw-dur': \`\${duration}ms\` }" aria-live="polite">
      <span v-if="out" :key="\`o\${out.key}\`" class="fx-kw__word fx-kw__word--out" aria-hidden="true">{{ out.text }}</span>
      <span v-if="cur" :key="\`i\${cur.key}\`" class="fx-kw__word" :class="{ 'fx-kw__word--in': cur.key > 1 }">{{ cur.text }}</span>
    </span>
    <span ref="measure" class="fx-kw__measure" aria-hidden="true">
      <span v-for="(w, i) in words" :key="i">{{ w }}</span>
    </span>
  </span>
</template>

<style scoped>
.fx-kw {
  display: inline-block;
  color: var(--fx-ink, #16181d);
}
.fx-kw--up {
  --fx-kw-out-rot: -90deg;
  --fx-kw-out-y: -0.45em;
  --fx-kw-in-rot: 90deg;
  --fx-kw-in-y: 0.45em;
}
.fx-kw--down {
  --fx-kw-out-rot: 90deg;
  --fx-kw-out-y: 0.45em;
  --fx-kw-in-rot: -90deg;
  --fx-kw-in-y: -0.45em;
}
.fx-kw__box {
  position: relative;
  display: inline-block;
  height: 1.2em;
  line-height: 1.2;
  overflow: clip; /* 用 clip 不用 hidden：hidden 会让基线变成盒子底边，词就和前后文字对不齐 */
  perspective: 600px;
}
/* 词都是绝对定位的，留一个看不见的字符给盒子提供文字基线 */
.fx-kw__box::before {
  content: '\\200b';
}
.fx-kw__word {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  text-align: center;
  white-space: nowrap;
  transform-origin: 50% 50%;
}
.fx-kw__word--in {
  animation: fx-kw-in var(--fx-kw-dur, 520ms) cubic-bezier(0.16, 1, 0.3, 1) both;
}
.fx-kw__word--out {
  animation: fx-kw-out var(--fx-kw-dur, 520ms) cubic-bezier(0.16, 1, 0.3, 1) both;
}
@keyframes fx-kw-in {
  from {
    transform: rotateX(var(--fx-kw-in-rot, 90deg)) translateY(var(--fx-kw-in-y, 0.45em));
    opacity: 0;
  }
  to {
    transform: rotateX(0deg) translateY(0);
    opacity: 1;
  }
}
@keyframes fx-kw-out {
  from {
    transform: rotateX(0deg) translateY(0);
    opacity: 1;
  }
  to {
    transform: rotateX(var(--fx-kw-out-rot, -90deg)) translateY(var(--fx-kw-out-y, -0.45em));
    opacity: 0;
  }
}
.fx-kw__measure {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  pointer-events: none;
}
.fx-kw__measure span {
  display: inline-block;
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  /* 取消 3D 翻转，只留 120ms 淡入淡出；循环本身已由 matchMedia 停掉 */
  .fx-kw__word--in {
    animation: fx-kw-fade-in 120ms ease both;
  }
  .fx-kw__word--out {
    animation: fx-kw-fade-out 120ms ease both;
  }
}
@keyframes fx-kw-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes fx-kw-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
</style>
`;export{e as default};