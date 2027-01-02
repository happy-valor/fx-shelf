var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 托盘进度从 0% 到 100% 的时长，单位毫秒 */
    duration?: number
    /** 对勾完成状态停留时长，单位毫秒 */
    hold?: number
    /** 完成后是否自动恢复为可下载状态 */
    autoReset?: boolean
    /** 按钮初始文字 */
    label?: string
  }>(),
  { duration: 1200, hold: 1600, autoReset: true, label: '下载' },
)

// idle → windup（蓄力）→ drop（落进托盘）→ loading（填进度）→ done（画对勾+停留）→ reset（收回）→ idle
type Phase = 'idle' | 'windup' | 'drop' | 'loading' | 'done' | 'reset'
const phase = ref<Phase>('idle')
const reduced = ref(false)
// 按钮被压到放不下文字时隐藏文字、放大图标，保证进度槽仍有 48px 以上
const narrow = ref(false)
const root = ref<HTMLButtonElement>()
let timer = 0

// JS 计时必须和 CSS 时长一致，集中在这里定义
const WINDUP = 120
const DROP = 260
const RESET = 220

const texts = computed(() => [props.label, \`\${props.label}中\`, \`已\${props.label}\`])
const active = computed(() =>
  phase.value === 'done' ? 2 : phase.value === 'idle' || phase.value === 'reset' ? 0 : 1,
)
const vars = computed(() => ({ '--fill-dur': \`\${reduced.value ? 0 : Math.max(0, props.duration)}ms\` }))

function later(ms: number, fn: () => void) {
  timer = window.setTimeout(fn, Math.max(0, ms))
}

function enterDone() {
  phase.value = 'done'
  if (!props.autoReset) return
  later(props.hold, () => {
    phase.value = 'reset'
    later(RESET, () => (phase.value = 'idle'))
  })
}

function start() {
  window.clearTimeout(timer)
  // 下载途中重复点击忽略；完成态再点立即恢复并重新触发
  if (phase.value !== 'idle' && phase.value !== 'done') return
  if (reduced.value) {
    // 减弱动态：跳过落位和描边动画，直接切状态
    phase.value = 'done'
    if (props.autoReset) later(props.hold, () => (phase.value = 'idle'))
    return
  }
  phase.value = 'windup'
  later(WINDUP, () => {
    phase.value = 'drop'
    later(DROP, () => {
      phase.value = 'loading'
      later(props.duration, enterDone)
    })
  })
}

onMounted(() => {
  const el = root.value!
  // container-type 会让按钮的内联尺寸按 0 算，在弹性布局里把卡片撑破；改成观察父容器，放不下一行文字就走窄版
  const ro = new ResizeObserver(() => {
    const p = el.parentElement
    narrow.value = !!p && p.clientWidth < 130
  })
  ro.observe(el.parentElement ?? el)
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  const onChange = (e: MediaQueryListEvent) => (reduced.value = e.matches)
  mq.addEventListener('change', onChange)
  onBeforeUnmount(() => {
    ro.disconnect()
    mq.removeEventListener('change', onChange)
    window.clearTimeout(timer)
  })
})
<\/script>

<template>
  <button
    ref="root"
    type="button"
    class="fx-dl"
    :class="[\`is-\${phase}\`, { 'is-narrow': narrow }]"
    :style="vars"
    :aria-busy="phase === 'loading'"
    @click="start"
  >
    <svg class="fx-dl__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path class="fx-dl__check" pathLength="100" d="M5 12.5l5 5 9.5-11" />
      <rect class="fx-dl__fill" x="5" y="13.5" width="14" height="3" rx="1.5" />
      <g class="fx-dl__tray">
        <path class="fx-dl__trayline" d="M5 15h14" />
        <path d="M5 11v4M19 11v4" />
      </g>
      <g class="fx-dl__arrow">
        <path d="M12 1v8" />
        <path d="M8 5l4 4 4-4" />
      </g>
    </svg>
    <span class="fx-dl__labelbox">
      <span v-for="(t, i) in texts" :key="i" class="fx-dl__txt" :class="{ 'is-on': i === active }" :aria-hidden="i !== active">{{ t }}</span>
    </span>
  </button>
</template>

<style scoped>
.fx-dl {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  padding: 13px 22px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}
.fx-dl.is-idle:hover {
  background: color-mix(in oklab, var(--fx-ink, #16181d) 8%, var(--fx-surface, #fff));
  border-color: color-mix(in oklab, var(--fx-ink, #16181d) 30%, var(--fx-line, #d9dce1));
}
.fx-dl:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-dl__icon { flex: none; width: 24px; height: 24px; overflow: visible; }
.fx-dl__icon path { fill: none; stroke: var(--fx-ink, #16181d); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.fx-dl__arrow { transform: translateY(0); transition: transform 0.2s ease, opacity 0.2s ease; }
.is-idle:hover .fx-dl__arrow { transform: translateY(2px); }
.is-windup .fx-dl__arrow { transform: translateY(-4px); transition: transform 0.12s ease-out; }
/* 蓄力停在 -4，此处落 10：箭尖原位 y=9，加 6 正好停在托盘横线（y=15）中央 */
.is-drop .fx-dl__arrow { transform: translateY(6px); transition: transform 0.26s cubic-bezier(0.34, 1.2, 0.64, 1); }
.is-loading .fx-dl__arrow,
.is-done .fx-dl__arrow { transform: translateY(6px); opacity: 0; }
.is-reset .fx-dl__arrow { animation: fx-dl-arrow-back 0.22s ease-in both; }
@keyframes fx-dl-arrow-back {
  from { transform: translateY(-6px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.is-loading .fx-dl__tray { animation: fx-dl-squish 0.18s ease-in-out; }
@keyframes fx-dl-squish {
  0%, 100% { transform: translateY(0); }
  40% { transform: translateY(2px); }
}
.fx-dl__tray { transition: opacity 0.15s ease; }
.is-done .fx-dl__tray { opacity: 0; } /* 对勾要自己占满图标，托盘还在会叠成一团 */
.fx-dl__trayline { transition: stroke-width 0.18s ease-in-out; }
.is-loading .fx-dl__trayline { stroke-width: 3; }
.fx-dl__fill { fill: var(--fx-accent, #e5482d); transform: scaleX(0); transform-box: fill-box; transform-origin: left center; }
.is-loading .fx-dl__fill { transform: scaleX(1); transition: transform var(--fill-dur, 1.2s) linear; }
.fx-dl__check { fill: none; stroke: var(--fx-accent, #e5482d); stroke-width: 2.5; stroke-dasharray: 100; stroke-dashoffset: 100; transition: stroke-dashoffset 0.18s ease-in; }
/* pathLength=100 把整条对勾归一，dashoffset 100→0 即先短边后长边；收回沿原路径回到 100 */
.is-done .fx-dl__check { stroke-dashoffset: 0; transition-duration: 0.22s; transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1); }
.fx-dl__labelbox { position: relative; min-width: 3em; height: 1.3em; text-align: center; }
.fx-dl__txt { position: absolute; inset: 0; white-space: nowrap; opacity: 0; transition: opacity 0.12s; }
.fx-dl__txt.is-on { opacity: 1; }
.fx-dl.is-narrow .fx-dl__labelbox { display: none; }
/* 隐藏文字后放大图标：托盘横线占 viewBox 的 14/24，84px 下进度槽约 49px，不低于 48px */
.fx-dl.is-narrow .fx-dl__icon { width: 84px; height: 84px; }
@media (prefers-reduced-motion: reduce) {
  .fx-dl,
  .fx-dl__arrow,
  .fx-dl__trayline,
  .fx-dl__fill,
  .fx-dl__check,
  .fx-dl__txt { transition: none; }
  .is-loading .fx-dl__tray,
  .is-reset .fx-dl__arrow { animation: none; }
  .is-reset .fx-dl__arrow { opacity: 1; }
}
</style>
`;export{e as default};