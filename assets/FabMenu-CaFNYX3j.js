var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 子按钮文字，按从近到远顺序排列 */
    actions?: string[]
    /** 相邻子按钮中心间距，单位 px */
    spacing?: number
    /** 相邻子按钮开始弹出的延迟，单位 ms */
    stagger?: number
    /** 单个子按钮从中心到终点的动画时长，单位 ms */
    duration?: number
    /** 点击子按钮后是否自动关闭菜单 */
    closeOnSelect?: boolean
  }>(),
  {
    actions: () => ['回复', '转发', '归档'],
    spacing: 64,
    stagger: 80,
    duration: 300,
    closeOnSelect: true,
  },
)

const main = ref<HTMLButtonElement>()
const open = ref(false)
const pressedIdx = ref(-1)
const dir = ref<'up' | 'down'>('up')
const eff = ref(props.spacing)

let reduced = false
let mq: MediaQueryList | undefined
let frame = 0
let timer: ReturnType<typeof setTimeout> | undefined

// 每个子按钮距主按钮中心的终点距离
const offsets = computed(() => props.actions.map((_, i) => (i + 1) * eff.value))

function measure() {
  const el = main.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const n = props.actions.length
  if (!n) return
  // 最远子按钮的外缘要留出 12px 视口边距
  const up = r.top - 12 + 6
  const down = window.innerHeight - r.bottom - 12 + 6
  dir.value = up >= n * props.spacing || up >= down ? 'up' : 'down'
  const avail = dir.value === 'up' ? up : down
  // 视口不够就把间距压到 40，再挤不下就保持 40（配合下方向下翻转兜底）
  eff.value = Math.max(40, Math.min(props.spacing, Math.floor(avail / n)))
}

function onResize() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(measure)
}

function toggle() {
  if (!props.actions.length) return
  clearTimeout(timer)
  pressedIdx.value = -1
  open.value = !open.value
  // 先摘类再强制回流，连点时主按钮的压弹能从当前一帧重新起播
  const el = main.value
  if (el) {
    el.classList.remove('fx-fab--pop')
    void el.offsetWidth
    el.classList.add('fx-fab--pop')
  }
}

function pick(i: number) {
  pressedIdx.value = i
  const done = () => {
    pressedIdx.value = -1
    if (props.closeOnSelect) open.value = false
  }
  clearTimeout(timer)
  if (reduced) {
    done()
    return
  }
  timer = setTimeout(done, 120)
}

function onEsc() {
  if (!open.value) return
  open.value = false
  main.value?.focus()
}

function onMqChange(e: MediaQueryListEvent) {
  reduced = e.matches
}

onMounted(() => {
  measure()
  window.addEventListener('resize', onResize)
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMqChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  mq?.removeEventListener('change', onMqChange)
  cancelAnimationFrame(frame)
  clearTimeout(timer)
})
<\/script>

<template>
  <div class="fx-fab" @keydown.esc="onEsc">
    <button
      v-for="(label, i) in actions"
      :key="i"
      type="button"
      class="fx-fab__item"
      :class="{ 'is-open': open }"
      :tabindex="open ? 0 : -1"
      @click="pick(i)"
      :style="{
        transform: pressedIdx === i
          ? \`translate(-50%, -50%) translateY(\${(dir === 'up' ? -offsets[i]! : offsets[i]!) * 0.6}px) scale(0.9)\`
          : open
            ? \`translate(-50%, -50%) translateY(\${dir === 'up' ? -offsets[i]! : offsets[i]!}px) scale(1)\`
            : 'translate(-50%, -50%) scale(0.35)',
        transitionDuration: \`\${duration}ms\`,
        transitionDelay: pressedIdx === i ? '0ms' : open ? \`\${i * stagger}ms\` : \`\${(actions.length - 1 - i) * stagger}ms\`,
      }"
    >
      {{ label }}
    </button>

    <button
      ref="main"
      type="button"
      class="fx-fab__main"
      :disabled="!actions.length"
      :aria-expanded="open"
      :aria-label="open ? '关闭菜单' : '打开菜单'"
      @click="toggle"
    >
      <span class="fx-fab__plus fx-fab__plus--a" :class="{ 'is-open': open }" aria-hidden="true" />
      <span class="fx-fab__plus fx-fab__plus--b" :class="{ 'is-open': open }" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.fx-fab {
  position: relative;
  display: inline-block;
  width: 56px;
  height: 56px;
}
.fx-fab__main {
  position: relative;
  z-index: 1;
  width: 56px;
  height: 56px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--fx-accent, #e5482d);
  cursor: pointer;
  box-shadow:
    0 8px 20px color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent),
    0 2px 6px color-mix(in srgb, var(--fx-ink, #16181d) 14%, var(--fx-surface, #fff));
}
.fx-fab--pop {
  animation: fx-fab-pop 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
@keyframes fx-fab-pop {
  0% { transform: scale(1); }
  50% { transform: scale(0.92); }
  100% { transform: scale(1); }
}
.fx-fab__main:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-fab__main:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.fx-fab__plus {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 22px;
  height: 2px;
  border-radius: 1px;
  background: var(--fx-ink, #16181d);
  transform: translate(-50%, -50%);
  transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-fab__plus--b {
  transform: translate(-50%, -50%) rotate(90deg);
}
.fx-fab__plus--a.is-open {
  transform: translate(-50%, -50%) rotate(45deg);
}
.fx-fab__plus--b.is-open {
  transform: translate(-50%, -50%) rotate(135deg);
}
.fx-fab__item {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 2;
  min-width: 44px;
  height: 44px;
  max-width: 140px;
  padding: 0 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, -50%) scale(0.35);
  transition-property: transform, opacity;
  transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  /* 终点态才有自己的小阴影，收回到中心时阴影已淡出 */
  box-shadow: 0 4px 10px color-mix(in srgb, var(--fx-ink, #16181d) 16%, transparent);
}
.fx-fab__item.is-open {
  opacity: 1;
  pointer-events: auto;
}
.fx-fab__item:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-fab__item {
    transition: none;
  }
  .fx-fab__plus {
    transition: none;
  }
  .fx-fab--pop {
    animation: none;
  }
}
</style>
`;export{e as default};