var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 纸飞机飞出或返回的单段动画时长，单位毫秒 */
    duration?: number
    /** 纸飞机飞出和返回的位移距离，单位像素 */
    distance?: number
    /** 纸飞机完全飞出后，开始从另一侧返回前的等待时间，单位毫秒 */
    returnDelay?: number
    /** 纸飞机图标大小，单位像素 */
    planeSize?: number
  }>(),
  { duration: 420, distance: 120, returnDelay: 120, planeSize: 18 },
)

// idle → out（飞出+等待）→ back（飞回）→ idle，一次点击只走一遍
const phase = ref<'idle' | 'out' | 'back'>('idle')
const reduced = ref(false)
let timer = 0

// 减弱动态时只留短暂透明度切换，飞行段压缩到 160ms，JS 计时和 CSS 用同一个值
const seg = computed(() => (reduced.value ? 160 : props.duration))
const vars = computed(() => ({
  '--dur': \`\${seg.value}ms\`,
  '--d': \`\${props.distance}px\`,
  '--dy': \`\${props.distance * 0.35}px\`,
}))

function send() {
  if (phase.value !== 'idle') return
  phase.value = 'out'
  timer = window.setTimeout(() => {
    phase.value = 'back'
    timer = window.setTimeout(() => {
      phase.value = 'idle'
      timer = 0
    }, seg.value)
  }, seg.value + props.returnDelay)
}

onMounted(() => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  const onChange = (e: MediaQueryListEvent) => {
    reduced.value = e.matches
  }
  mq.addEventListener('change', onChange)
  onBeforeUnmount(() => {
    mq.removeEventListener('change', onChange)
    window.clearTimeout(timer)
  })
})
<\/script>

<template>
  <button
    type="button"
    class="fx-send"
    :class="\`is-\${phase}\`"
    :style="vars"
    :disabled="phase !== 'idle'"
    @click="send"
  >
    <span class="fx-send__label">发送</span>
    <!-- clip-path 拼出机头朝右的纸飞机，不用图片；纯装饰 -->
    <span
      class="fx-send__plane"
      aria-hidden="true"
      :style="{ width: \`\${planeSize}px\`, height: \`\${planeSize * 0.8}px\` }"
    ></span>
  </button>
</template>

<style scoped>
.fx-send {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 26px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
}
.fx-send:hover:not(:disabled) {
  border-color: color-mix(in oklab, var(--fx-ink, #16181d) 35%, var(--fx-line, #d9dce1));
}
.fx-send:active:not(:disabled) {
  background: color-mix(in oklab, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff));
}
.fx-send:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-send:disabled {
  cursor: default;
}
.fx-send__label {
  transition-property: opacity, transform;
  transition-duration: var(--dur, 420ms);
  transition-timing-function: cubic-bezier(0.16, 0.84, 0.44, 1);
}
/* out 期间 animation 的 both 保持透明终点，等待段不会让飞机闪回原位 */
.fx-send.is-out .fx-send__label,
.fx-send.is-back .fx-send__label {
  opacity: 0;
  transform: translateX(-4px);
}
.fx-send__plane {
  flex-shrink: 0;
  background: var(--fx-accent, #e5482d);
  clip-path: polygon(100% 50%, 0 0, 22% 50%, 0 100%);
}
.fx-send.is-out .fx-send__plane {
  animation: fx-send-out var(--dur, 420ms) cubic-bezier(0.22, 0.61, 0.36, 1) both;
}
.fx-send.is-back .fx-send__plane {
  animation: fx-send-back var(--dur, 420ms) cubic-bezier(0.16, 0.84, 0.44, 1) both;
}
@keyframes fx-send-out {
  from {
    transform: translate(0, 0) rotate(0) scale(1);
    opacity: 1;
  }
  to {
    transform: translate(var(--d, 120px), calc(var(--dy, 42px) * -1)) rotate(12deg) scale(0.92);
    opacity: 0;
  }
}
@keyframes fx-send-back {
  from {
    transform: translate(calc(var(--d, 120px) * -1), var(--dy, 42px)) rotate(-12deg) scale(0.92);
    opacity: 0;
  }
  to {
    transform: translate(0, 0) rotate(0) scale(1);
    opacity: 1;
  }
}
@keyframes fx-send-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
@keyframes fx-send-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-send.is-out .fx-send__plane {
    animation-name: fx-send-fade-out;
    animation-timing-function: linear;
  }
  .fx-send.is-back .fx-send__plane {
    animation-name: fx-send-fade-in;
    animation-timing-function: linear;
  }
  .fx-send.is-out .fx-send__label,
  .fx-send.is-back .fx-send__label {
    transform: none;
  }
}
</style>
`;export{e as default};