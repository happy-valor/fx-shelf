var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 步骤数量，至少为 1 */
    stepCount?: number
    /** 连线填充时长，单位毫秒 */
    duration?: number
    /** 圆点直径，单位像素 */
    dotSize?: number
    /** 连线粗细，单位像素 */
    lineWidth?: number
  }>(),
  { stepCount: 3, duration: 360, dotSize: 18, lineWidth: 2 },
)

const done = ref(0) // 已完成圆点数，等于 stepCount 时整个组件进入完成状态
const active = ref(0) // 当前圆点下标，点击后延迟到连线填到 60% 才前进
const popping = ref(false)
let busy = false
const timers: number[] = []

// 对勾、连线各段延迟是规格定死的，只有连线时长走参数
const LINE_DELAY = 120
const POP_AT = 0.6 // 连线填到几成时下一圆点变为当前
const POP_MS = 260

const n = computed(() => Math.max(1, Math.round(props.stepCount)))
const steps = computed(() => Array.from({ length: n.value }, (_, i) => i))

function advance(i: number) {
  if (busy || i !== active.value || i >= n.value) return
  done.value++
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    active.value = done.value
    return
  }
  busy = true
  const activateAt = LINE_DELAY + props.duration * POP_AT
  timers.push(
    window.setTimeout(() => {
      active.value = done.value
      popping.value = true
    }, activateAt),
  )
  timers.push(window.setTimeout(() => (popping.value = false), activateAt + POP_MS))
  timers.push(window.setTimeout(() => (busy = false), Math.max(LINE_DELAY + props.duration, activateAt + POP_MS)))
}

onBeforeUnmount(() => timers.forEach((t) => window.clearTimeout(t)))
<\/script>

<template>
  <div
    class="fx-ps"
    role="group"
    aria-label="进度步骤"
    :style="{ '--dot': \`\${dotSize}px\`, '--lw': \`\${lineWidth}px\`, '--dur': \`\${duration}ms\` }"
  >
    <template v-for="i in steps" :key="i">
      <span class="fx-ps__item">
        <!-- data-fx-target 只落在当前圆点上：只有它能推进，打在容器上会落到连线或未来圆点 -->
        <button
          type="button"
          class="fx-ps__dot"
          :class="{ 'is-current': i === active, 'is-done': i < done, 'is-pop': i === active && popping }"
          :data-fx-target="i === active ? '' : undefined"
          :aria-current="i === active ? 'step' : undefined"
          :aria-label="\`第 \${i + 1} 步\`"
          @click="advance(i)"
        >
          <svg class="fx-ps__check" viewBox="0 0 24 24" aria-hidden="true">
            <!-- pathLength=1 让描边动画跟圆点大小无关 -->
            <path d="M7.5 12.5 L11 16 L16.5 9" pathLength="1" />
          </svg>
        </button>
        <span class="fx-ps__slot"><slot name="step" :index="i" /></span>
      </span>
      <span v-if="i < n - 1" class="fx-ps__line" :class="{ 'is-filled': i < done }">
        <span class="fx-ps__fill" />
      </span>
    </template>
  </div>
</template>

<style scoped>
.fx-ps {
  display: flex;
  align-items: flex-start;
  max-width: 100%;
}
.fx-ps__item {
  flex: none;
  position: relative;
}
.fx-ps__dot {
  box-sizing: border-box;
  width: var(--dot);
  height: var(--dot);
  padding: 0;
  border: 2px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  display: grid;
  place-items: center;
  font: inherit;
  cursor: default;
  transition:
    border-color 0.26s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 180ms ease-out;
}
.fx-ps__dot.is-current {
  border-color: var(--fx-accent, #e5482d);
  cursor: pointer;
}
.fx-ps__dot.is-current:hover {
  background-color: color-mix(in srgb, var(--fx-accent, #e5482d) 10%, var(--fx-surface, #fff));
}
.fx-ps__dot.is-done {
  border-color: var(--fx-accent, #e5482d);
  background-color: var(--fx-accent, #e5482d);
}
.fx-ps__dot:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-ps__dot.is-pop {
  animation: fx-ps-pop 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes fx-ps-pop {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.12);
  }
}
.fx-ps__check {
  width: 100%;
  height: 100%;
}
.fx-ps__check path {
  fill: none;
  stroke: var(--fx-surface, #fff);
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}
.fx-ps__dot.is-done .fx-ps__check path {
  animation: fx-ps-draw 240ms cubic-bezier(0.22, 1, 0.36, 1) 60ms forwards;
}
@keyframes fx-ps-draw {
  to {
    stroke-dashoffset: 0;
  }
}
.fx-ps__line {
  /* 可用宽度不足时连线先收缩，圆点不重叠 */
  flex: 1 1 auto;
  min-width: 20px;
  height: var(--lw);
  /* 连线中心对准圆点中心，下面挂的标签不改变这个位置 */
  margin-top: calc((var(--dot) - var(--lw)) / 2);
  background: var(--fx-line, #d9dce1);
}
.fx-ps__fill {
  display: block;
  height: 100%;
  background: var(--fx-accent, #e5482d);
  transform: scaleX(0);
  transform-origin: left;
}
.fx-ps__line.is-filled .fx-ps__fill {
  transform: scaleX(1);
  transition: transform var(--dur) cubic-bezier(0.22, 1, 0.36, 1) 120ms;
}
.fx-ps__slot {
  /* 标签挂在圆点下面但不参与排布：文字再宽也不会把连线挤短 */
  position: absolute;
  top: calc(var(--dot) + 6px);
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .fx-ps__dot,
  .fx-ps__fill {
    transition: none;
  }
  .fx-ps__dot.is-pop {
    animation: none;
  }
  .fx-ps__dot.is-done .fx-ps__check path {
    animation: none;
    stroke-dashoffset: 0;
  }
}
</style>
`;export{e as default};