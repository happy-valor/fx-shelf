var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 按顺序逐段出现的文字片段。 */
    segments?: string[]
    /** 每段淡入上移时长，单位 ms。 */
    enterDuration?: number
    /** 两段开始出现之间的间隔，单位 ms。 */
    segmentDelay?: number
    /** 全部出现后保持时长，单位 ms。 */
    holdDuration?: number
    /** 光标闪烁周期，单位 ms；0 表示常亮。 */
    cursorBlink?: number
  }>(),
  {
    segments: () => ['正在整理答案：', '先确认问题，', '再给出三条建议。'],
    enterDuration: 320,
    segmentDelay: 160,
    holdDuration: 1200,
    cursorBlink: 1000,
  },
)

const bodyRef = ref<HTMLElement>()
const revealed = ref(0)
const fading = ref(false)
// 重播间隙光标要瞬移回起点，不滑回去，否则空档里会看见它跑一遍（FLIP 的复位帧）
const snap = ref(false)
const cursorPos = ref({ x: 0, y: 0 })

let segEls: (HTMLElement | undefined)[] = []
let timer: ReturnType<typeof setTimeout> | undefined
let raf = 0
let mq: MediaQueryList | undefined

function setSegEl(i: number, el: unknown) {
  segEls[i] = el instanceof HTMLElement ? el : undefined
}

// 光标停在最后一段已出现文字的末尾；片段换行时取该段最后一个矩形
function moveCursor(idx: number) {
  void nextTick().then(() => {
    const body = bodyRef.value
    if (!body) return
    const rects = idx >= 0 ? segEls[idx]?.getClientRects() : undefined
    if (rects && rects.length) {
      const r = rects[rects.length - 1]!
      const b = body.getBoundingClientRect()
      cursorPos.value = { x: r.right - b.left, y: r.top - b.top }
    } else {
      cursorPos.value = { x: 0, y: 0 }
    }
  })
}

function play() {
  clearTimeout(timer)
  fading.value = false
  snap.value = true
  revealed.value = 0
  moveCursor(-1)
  if (mq?.matches) {
    // 减弱动态：段文字由 CSS 直接全显，光标常亮，不排任何定时器
    revealed.value = props.segments.length
    moveCursor(props.segments.length - 1)
    return
  }
  // 让光标的零时长复位先生效一帧，再开始播放
  raf = requestAnimationFrame(() => {
    snap.value = false
    reveal(0)
  })
}

function reveal(i: number) {
  revealed.value = i + 1
  moveCursor(i)
  if (i + 1 < props.segments.length) {
    timer = setTimeout(() => reveal(i + 1), props.segmentDelay)
  } else {
    timer = setTimeout(fadeOut, props.enterDuration + props.holdDuration)
  }
}

function fadeOut() {
  fading.value = true
  timer = setTimeout(() => {
    revealed.value = 0
    snap.value = true
    moveCursor(-1)
    // 停顿 300ms 再从第一段重播
    timer = setTimeout(() => {
      snap.value = false
      fading.value = false
      reveal(0)
    }, 300)
  }, Math.round(props.enterDuration * 0.6))
}

const bodyStyle = computed(() => ({
  transitionDuration: \`\${Math.round(props.enterDuration * 0.6)}ms\`,
}))

const cursorStyle = computed(() => ({
  transform: \`translate(\${cursorPos.value.x}px, \${cursorPos.value.y}px)\`,
  transitionDuration: snap.value ? '0ms' : \`\${props.enterDuration}ms\`,
  animationName: props.cursorBlink > 0 ? 'fx-cs-blink' : 'none',
  animationDuration: \`\${props.cursorBlink}ms\`,
}))

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  mq.addEventListener('change', play)
  play()
})

// 片段在播放中变化：取消当前计时器，从第一段重新开始
watch(() => props.segments, play, { deep: true })

onBeforeUnmount(() => {
  clearTimeout(timer)
  cancelAnimationFrame(raf)
  mq?.removeEventListener('change', play)
})
<\/script>

<template>
  <div class="fx-cs">
    <div ref="bodyRef" class="fx-cs__body" :class="{ 'is-out': fading }" :style="bodyStyle">
      <span
        v-for="(seg, i) in segments"
        :key="i"
        :ref="(el) => setSegEl(i, el)"
        class="fx-cs__seg"
        :class="{ 'is-in': i < revealed }"
        :style="{ transitionDuration: \`\${enterDuration}ms\` }"
      >{{ seg }}</span>
      <span class="fx-cs__cursor" :style="cursorStyle" aria-hidden="true"></span>
    </div>
  </div>
</template>

<style scoped>
.fx-cs {
  display: block;
  max-width: 100%;
  color: var(--fx-ink, #16181d);
}
/* 所有片段初始 opacity 0 但保留占位，容器高度按完整文本预留 */
.fx-cs__body {
  position: relative;
  display: block;
  min-height: 1.2em;
  transition-property: opacity, transform;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-cs__body.is-out {
  opacity: 0;
  transform: translateY(-6px);
}
.fx-cs__seg {
  display: inline-block;
  white-space: pre-wrap;
  opacity: 0;
  transform: translateY(8px);
  transition-property: opacity, transform;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-cs__seg.is-in {
  opacity: 1;
  transform: none;
}
.fx-cs__cursor {
  position: absolute;
  top: 0;
  left: 0;
  width: 2px;
  height: 1em;
  background: var(--fx-accent, #e5482d);
  transform: translate(0, 0);
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
@keyframes fx-cs-blink {
  0%,
  49.9% {
    opacity: 1;
  }
  50%,
  100% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-cs__body,
  .fx-cs__seg {
    transition: none;
  }
  .fx-cs__seg {
    opacity: 1;
    transform: none;
  }
  .fx-cs__cursor {
    /* 闪烁写在行内样式里，这里要压过它 */
    animation: none !important;
    opacity: 1;
  }
}
</style>
`;export{e as default};