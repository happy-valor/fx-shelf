var e=`<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 未加载时按钮显示的文字 */
    idleText?: string
    /** 从开始旋转到展开结果之间的毫秒数 */
    loadingDuration?: number
    /** 加载完成后按钮展开显示的结果文字 */
    resultText?: string
    /** 结果文字停留毫秒数，0 表示不自动恢复 */
    resultDuration?: number
  }>(),
  { idleText: '提交', loadingDuration: 1600, resultText: '已完成', resultDuration: 1200 },
)

const btn = ref<HTMLButtonElement>()
const ghost = ref<HTMLSpanElement>()
const phase = ref<'idle' | 'spin' | 'result' | 'back'>('idle')
// 按钮的受控宽度；null 表示回到由内部占位撑开的自动宽度
const w = ref<number | null>(null)
const spinOut = ref(false)
const showArc = ref(false)
let reduced = false
let timers: number[] = []

const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
const clearAll = () => {
  for (const t of timers) window.clearTimeout(t)
  timers = []
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})
onBeforeUnmount(clearAll)

async function start() {
  if (phase.value !== 'idle') return
  const el = btn.value!
  const idleW = el.offsetWidth
  const resultW = Math.max((ghost.value?.offsetWidth ?? 0) + 2, 44)
  // 收起 320ms + 展开 380ms：加载时长比总和还短就来不及转，跳过旋转弧直接切换状态
  const arc = !reduced && props.loadingDuration >= 700
  // 先把 auto 宽度锁成具体像素再收缩，width: auto 不参与过渡
  w.value = idleW
  await nextTick()
  el.getBoundingClientRect()
  phase.value = 'spin'
  w.value = 44
  showArc.value = arc
  later(Math.max(props.loadingDuration, 320), () => {
    const expand = () => {
      phase.value = 'result'
      w.value = resultW
      if (props.resultDuration > 0) {
        later(props.resultDuration, () => {
          phase.value = 'back'
          w.value = idleW
          later(300, () => {
            phase.value = 'idle'
            w.value = null
          })
        })
      }
    }
    if (arc) {
      // 先单独淡出弧，隔一帧再展开；同一帧改会让元素带着最终样式出现，过渡不生效
      spinOut.value = true
      later(20, () => {
        expand()
        later(200, () => (spinOut.value = false))
      })
    } else {
      expand()
    }
  })
}
<\/script>

<template>
  <button
    ref="btn"
    type="button"
    class="fx-lb"
    :class="\`fx-lb--\${phase}\`"
    :style="{ width: w ? w + 'px' : undefined }"
    :disabled="phase !== 'idle'"
    :aria-busy="phase === 'spin'"
    :aria-label="phase === 'result' || phase === 'back' ? resultText : idleText"
    @click="start"
  >
    <span class="fx-lb__spacer" aria-hidden="true">{{ idleText }}</span>
    <span ref="ghost" class="fx-lb__ghost" aria-hidden="true">{{ resultText }}</span>
    <span class="fx-lb__label" :class="{ 'fx-lb__label--hide': phase !== 'idle' }" aria-hidden="true">{{ idleText }}</span>
    <Transition name="fx-lb-r">
      <span v-if="phase === 'result'" class="fx-lb__label fx-lb__label--result" aria-hidden="true">{{ resultText }}</span>
    </Transition>
    <span v-show="phase === 'spin'" class="fx-lb__arc" :class="{ 'fx-lb__arc--on': showArc, 'fx-lb__arc--out': spinOut }" aria-hidden="true"></span>
  </button>
</template>

<style scoped>
.fx-lb {
  position: relative;
  display: inline-block;
  box-sizing: border-box;
  height: 44px;
  min-width: 44px;
  max-width: 100%;
  padding: 0 var(--fx-lb-pad, 20px);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font-family: inherit;
  font-size: 15px;
  white-space: nowrap;
  cursor: pointer;
  overflow: hidden;
  transition:
    width 320ms cubic-bezier(0.2, 0, 0, 1),
    border-radius 320ms cubic-bezier(0.2, 0, 0, 1);
}
.fx-lb--spin {
  border-radius: 999px;
}
.fx-lb--result {
  transition:
    width 380ms cubic-bezier(0.2, 0, 0, 1),
    border-radius 380ms cubic-bezier(0.2, 0, 0, 1);
}
.fx-lb--back {
  transition: width 300ms cubic-bezier(0.2, 0, 0, 1);
}
.fx-lb:disabled {
  cursor: wait;
}
.fx-lb:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
/* 占位与镜像只负责撑宽/量宽，画面由 .fx-lb__label 叠层负责 */
.fx-lb__spacer {
  visibility: hidden;
}
.fx-lb__ghost {
  position: absolute;
  top: 0;
  left: 0;
  padding: 0 var(--fx-lb-pad, 20px);
  visibility: hidden;
  pointer-events: none;
}
.fx-lb__label {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  padding: 0 var(--fx-lb-pad, 20px);
  line-height: 42px;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  transition:
    opacity 120ms ease,
    transform 120ms ease;
}
.fx-lb__label--hide {
  opacity: 0;
  transform: scale(0.96);
}
.fx-lb__label--result {
  color: var(--fx-accent, #e5482d);
}
.fx-lb-r-enter-from {
  opacity: 0;
  transform: scale(0.92);
}
.fx-lb-r-enter-active {
  transition:
    opacity 220ms cubic-bezier(0.2, 0, 0, 1),
    transform 220ms cubic-bezier(0.2, 0, 0, 1);
}
.fx-lb-r-leave-active {
  transition: opacity 200ms ease;
}
.fx-lb-r-leave-to {
  opacity: 0;
}
/* 三边线色做底环，一条强调色边约占整圈 25% 当旋转弧 */
.fx-lb__arc {
  position: absolute;
  left: 50%;
  top: 50%;
  box-sizing: border-box;
  width: 22px;
  height: 22px;
  margin: -11px 0 0 -11px;
  border: 3px solid var(--fx-line, #d9dce1);
  border-top-color: var(--fx-accent, #e5482d);
  border-radius: 50%;
  opacity: 0;
  transition:
    opacity 200ms ease,
    transform 200ms ease;
}
.fx-lb__arc--on {
  opacity: 1;
  animation: fx-lb-rot 900ms linear infinite;
}
.fx-lb__arc--out {
  opacity: 0;
  transform: scale(0);
}
@keyframes fx-lb-rot {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-lb,
  .fx-lb--result,
  .fx-lb--back,
  .fx-lb__label,
  .fx-lb__arc,
  .fx-lb-r-enter-active,
  .fx-lb-r-leave-active {
    transition: none;
  }
  .fx-lb__arc--on {
    animation: none;
  }
}
</style>
`;export{e as default};