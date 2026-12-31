var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 循环播放的句子数组 */
    phrases?: string[]
    /** 逐字打出的间隔，单位毫秒 */
    typingSpeed?: number
    /** 逐字删除的间隔，单位毫秒 */
    deletingSpeed?: number
    /** 打完一句后的停顿时间，单位毫秒 */
    pauseAfterTyped?: number
    /** 删空一句后的停顿时间，单位毫秒 */
    pauseAfterDeleted?: number
  }>(),
  {
    phrases: () => ['正在编译组件库', '正在优化动效', '正在准备发布'],
    typingSpeed: 70,
    deletingSpeed: 35,
    pauseAfterTyped: 1200,
    pauseAfterDeleted: 400,
  },
)

type Ch = { ch: string; key: number; leaving: boolean }

const chars = ref<Ch[]>([])
const caretBlink = ref(false)
const reducedView = ref(false)
// aria-live 只放整句，逐字增删不进朗读队列
const lineText = ref('')

// 最长的一句藏在流里撑住宽高，真正打字的行浮在上面，换句时布局不跳
const spacerText = computed(() => props.phrases.reduce((a, b) => (b.length > a.length ? b : a), '') || '—')

let timer = 0
let removals: number[] = []
let idx = 0
let pos = 0
let keySeq = 0
let reduced = false

function clearTimers() {
  window.clearTimeout(timer)
  timer = 0
  for (const t of removals) window.clearTimeout(t)
  removals = []
}

function typeStep() {
  const phrase = props.phrases[idx] ?? ''
  if (pos < phrase.length) {
    chars.value.push({ ch: phrase[pos++]!, key: ++keySeq, leaving: false })
    timer = window.setTimeout(typeStep, props.typingSpeed)
  } else {
    caretBlink.value = true
    timer = window.setTimeout(() => {
      caretBlink.value = false
      deleteStep()
    }, props.pauseAfterTyped)
  }
}

function deleteStep() {
  const list = chars.value
  const last = list[list.length - 1]
  if (!last) {
    timer = window.setTimeout(() => {
      idx = (idx + 1) % props.phrases.length
      startPhrase()
    }, props.pauseAfterDeleted)
    return
  }
  // 已经标记删除的字符等自己的 100ms 淡出，别重复排定时器
  if (!last.leaving) {
    last.leaving = true
    removals.push(
      window.setTimeout(() => {
        const i = chars.value.findIndex((c) => c.key === last.key)
        if (i > -1) chars.value.splice(i, 1)
      }, 100),
    )
  }
  timer = window.setTimeout(deleteStep, props.deletingSpeed)
}

function startPhrase() {
  pos = 0
  lineText.value = props.phrases[idx] ?? ''
  typeStep()
}

function restart() {
  clearTimers()
  chars.value = []
  caretBlink.value = false
  idx = 0
  pos = 0
  if (reduced) {
    // 减弱动态：不逐字、不停顿循环，只把第一句整句淡入一次
    reducedView.value = true
    const text = props.phrases[0] ?? '—'
    lineText.value = text
    chars.value = [...text].map((ch) => ({ ch, key: ++keySeq, leaving: false }))
    return
  }
  if (!props.phrases.length) {
    lineText.value = ''
    chars.value = [{ ch: '—', key: ++keySeq, leaving: false }]
    return
  }
  startPhrase()
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  restart()
})

// 句子表变了：按规格重置到第一句并清空当前文字
watch(() => props.phrases, restart)

onBeforeUnmount(clearTimers)
<\/script>

<template>
  <span class="fx-tw" :class="{ 'fx-tw--reduced': reducedView }">
    <span class="fx-tw__spacer" aria-hidden="true">{{ spacerText }}</span>
    <span class="fx-tw__line" aria-hidden="true"
      ><span v-for="c in chars" :key="c.key" class="fx-tw__char" :class="{ 'fx-tw__char--leaving': c.leaving }">{{ c.ch }}</span
      ><span class="fx-tw__caret" :class="{ 'fx-tw__caret--blink': caretBlink }"></span
    ></span>
    <span class="fx-tw__sr" aria-live="polite">{{ lineText }}</span>
  </span>
</template>

<style scoped>
.fx-tw {
  position: relative;
  display: inline-block;
  color: var(--fx-ink, #16181d);
  line-height: 1.4;
}
.fx-tw__spacer {
  visibility: hidden;
}
.fx-tw__line {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}
.fx-tw__char {
  display: inline-block;
  animation: fx-tw-char-in 120ms ease-out both;
}
.fx-tw__char--leaving {
  animation: fx-tw-char-out 100ms ease-in forwards;
}
.fx-tw__caret {
  display: inline-block;
  width: 2px;
  height: 1.1em;
  margin-left: 1px;
  vertical-align: -0.18em;
  background: var(--fx-accent, #e5482d);
}
.fx-tw__caret--blink {
  animation: fx-tw-blink 1s ease-in-out infinite;
}
.fx-tw__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.fx-tw--reduced .fx-tw__line {
  animation: fx-tw-line-fade 600ms ease both;
}
@keyframes fx-tw-char-in {
  from {
    opacity: 0;
    transform: translateY(0.12em);
  }
}
@keyframes fx-tw-char-out {
  to {
    opacity: 0;
    transform: translateY(-0.12em);
  }
}
@keyframes fx-tw-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0;
  }
}
@keyframes fx-tw-line-fade {
  from {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  /* 逐字位移和闪烁由 matchMedia 停掉循环兜底，这里再确保残留元素也不动 */
  .fx-tw__char,
  .fx-tw__char--leaving,
  .fx-tw__caret--blink {
    animation: none;
  }
}
</style>
`;export{e as default};