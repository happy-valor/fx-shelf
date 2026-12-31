var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// data-fx-target 从外面传进来，落到刷新按钮而不是外层容器，点击和 Tab 才对准它
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** 列表内容；点刷新会换一批排列重新入场 */
    items: string[]
    /** 相邻列表项入场间隔毫秒数 */
    staggerMs?: number
    /** 单个列表项入场动画时长 */
    durationMs?: number
    /** 列表项入场前相对最终位置的垂直偏移像素 */
    distance?: number
    /** 列表项入场缓动曲线 */
    easing?: string
  }>(),
  { staggerMs: 70, durationMs: 360, distance: 18, easing: 'cubic-bezier(0.22, 1, 0.3, 1)' },
)

const shown = ref<string[]>(props.items.slice())
const phase = ref<'in' | 'out'>('in')
// 入场要先在偏移位停一帧再落到最终位，同一帧改样式过渡不会触发
const started = ref(false)
let reduce = false
let swapTimer: number | undefined
let frame = 0

// 条数多时压缩间隔，保证最后一条也在 1.2s 内落位
function enterDelay(i: number) {
  const n = shown.value.length
  if (n < 2) return 0
  const step = Math.min(props.staggerMs, Math.max(0, 1200 - props.durationMs) / (n - 1))
  return Math.round(i * step)
}

function itemStyle(i: number) {
  if (phase.value === 'out') {
    // 退场统一 160ms，不交错；减弱动态时缩短到 120ms
    return {
      transform: reduce ? 'none' : 'translateY(-8px)',
      opacity: '0',
      transitionProperty: 'transform, opacity',
      transitionDuration: \`\${reduce ? 120 : 160}ms\`,
      transitionTimingFunction: 'ease-out',
    }
  }
  if (!started.value) {
    // 预入场位：不带过渡，先把这一帧画出来
    return {
      transform: \`translateY(\${reduce ? 0 : props.distance}px)\`,
      opacity: '0',
      transitionProperty: 'none',
    }
  }
  return {
    transform: 'translateY(0px)',
    opacity: '1',
    transitionProperty: 'transform, opacity',
    transitionDuration: \`\${reduce ? 120 : props.durationMs}ms\`,
    transitionDelay: \`\${enterDelay(i)}ms\`,
    transitionTimingFunction: props.easing,
  }
}

function reshuffled() {
  const list = props.items.slice()
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const t = list[i]!
    list[i] = list[j]!
    list[j] = t
  }
  return list
}

function refresh() {
  // 连点时掐掉上一轮的换列表定时，从当前状态重新退场，动画不叠加
  window.clearTimeout(swapTimer)
  cancelAnimationFrame(frame)
  if (shown.value.length === 0) {
    shown.value = reshuffled()
    return
  }
  phase.value = 'out'
  swapTimer = window.setTimeout(() => {
    shown.value = reshuffled()
    phase.value = 'in'
    startEnter()
  }, reduce ? 120 : 160)
}

// 换列表后先让预入场位画出一帧（两层 rAF），再改样式，否则过渡不会触发
function startEnter() {
  started.value = false
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      started.value = true
    })
  })
}

onMounted(() => {
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  startEnter()
})

onBeforeUnmount(() => {
  window.clearTimeout(swapTimer)
  cancelAnimationFrame(frame)
})
<\/script>

<template>
  <div class="fx-stagger">
    <button type="button" class="fx-stagger__refresh" v-bind="$attrs" @click="refresh">刷新</button>
    <ul class="fx-stagger__list">
      <li v-for="(text, i) in shown" :key="i" class="fx-stagger__item" :style="itemStyle(i)">{{ text }}</li>
    </ul>
    <p v-if="shown.length === 0" class="fx-stagger__empty">暂无待办事项</p>
  </div>
</template>

<style scoped>
.fx-stagger {
  display: grid;
  gap: 12px;
  width: min(320px, 100%);
}
.fx-stagger__refresh {
  justify-self: start;
  padding: 8px 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  color: var(--fx-accent, #e5482d);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
.fx-stagger__refresh:hover {
  border-color: color-mix(in srgb, var(--fx-accent, #e5482d) 50%, var(--fx-line, #d9dce1));
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 8%, var(--fx-surface, #fff));
}
.fx-stagger__refresh:active {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 16%, var(--fx-surface, #fff));
}
.fx-stagger__refresh:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-stagger__list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.fx-stagger__item {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  height: 38px;
  padding: 0 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font-size: 14px;
}
.fx-stagger__empty {
  margin: 0;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 13px;
}
</style>
`;export{e as default};