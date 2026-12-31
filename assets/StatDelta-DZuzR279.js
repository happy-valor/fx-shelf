var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 点击时依次切换的数值和涨跌百分比；delta 正负决定箭头方向 */
    data?: Array<{ value: number; delta: number }>
    /** 箭头翻转时长（毫秒），数字切换和底色闪烁按比例变化 */
    duration?: number
    /** 底色闪烁峰值透明度，范围 0 到 1 */
    flashIntensity?: number
    /** 是否显示涨跌百分比 */
    showDelta?: boolean
  }>(),
  {
    data: () => [
      { value: 128, delta: 12 },
      { value: 142, delta: 18 },
      { value: 119, delta: -18 },
      { value: 137, delta: 15 },
    ],
    duration: 360,
    flashIntensity: 0.18,
    showDelta: true,
  },
)

const index = ref(0), tick = ref(0), angle = ref(0)
const leaving = ref<string | null>(null), leavingDelta = ref<string | null>(null)
const flat = ref(false), snap = ref(false), pulse = ref(false)
const flashing = ref(false), reduced = ref(false)
let leavingTimer = 0, flashTimer = 0, pulseTimer = 0, snapRaf = 0, pulseRaf = 0
let mq: MediaQueryList | undefined

const fmt = (v: number) => v.toLocaleString('en-US')
const deltaText = (d: number) => \`\${d > 0 ? '+' : ''}\${d}%\`
const dirOf = (d: number) => (d > 0 ? 'up' : d < 0 ? 'down' : 'flat')

const hasData = computed(() => props.data.length > 0)
const current = computed(() => (hasData.value ? props.data[index.value]! : null))
const valueText = computed(() => (current.value ? fmt(current.value.value) : '—'))
const delta = computed(() => (current.value ? deltaText(current.value.delta) : ''))
// 占位用最长的一项撑住宽度，数字变化时箭头不会左右跳动
const sizerValue = computed(() => '0'.repeat(props.data.reduce((m, d) => Math.max(m, fmt(d.value).length), 1)))
const sizerDelta = computed(() => '+0'.repeat(props.data.reduce((m, d) => Math.max(m, deltaText(d.delta).length), 1)))

const peak = computed(() =>
  \`color-mix(in srgb, var(--fx-accent, #e5482d) \${Math.min(Math.max(props.flashIntensity, 0), 1) * 100}%, var(--fx-surface, #fff))\`,
)
// 峰值固定在 120ms，回落用掉剩下的时长，两段拼成 duration * 1.4
const capsuleStyle = computed(() => ({
  backgroundColor: flashing.value ? peak.value : 'var(--fx-surface, #fff)',
  transitionDuration: flashing.value ? '120ms' : \`\${Math.max(props.duration * 1.4 - 120, 0)}ms\`,
}))
const numStyle = computed(() => ({ animationDuration: \`\${props.duration * 0.7}ms\` }))
const deltaStyle = computed(() => ({ animationDuration: \`\${props.duration * 0.6}ms\` }))
const rotorStyle = computed(() => ({ transform: \`rotateX(\${angle.value}deg)\`, transitionDuration: \`\${props.duration}ms\` }))
const ariaText = computed(() => (hasData.value ? \`\${valueText.value}\${props.showDelta ? \`，\${delta.value}\` : ''}\` : '暂无数据'))

if (hasData.value) {
  const d = dirOf(props.data[0]!.delta)
  angle.value = d === 'down' ? 180 : 0
  flat.value = d === 'flat'
}

function doPulse() {
  pulse.value = true
  clearTimeout(pulseTimer)
  // 两帧后再取消 class，保证缩放动画从头重播
  pulseRaf = requestAnimationFrame(() => {
    pulseRaf = requestAnimationFrame(() => {
      pulseTimer = window.setTimeout(() => (pulse.value = false), 140)
    })
  })
}

function doFlash() {
  if (reduced.value) return
  clearTimeout(flashTimer)
  flashing.value = true
  flashTimer = window.setTimeout(() => (flashing.value = false), 120)
}

function next() {
  if (!hasData.value) return
  const prev = current.value!
  index.value = (index.value + 1) % props.data.length
  const cur = current.value!
  tick.value++
  leaving.value = fmt(prev.value)
  leavingDelta.value = deltaText(prev.delta)
  clearTimeout(leavingTimer)
  leavingTimer = window.setTimeout(() => {
    leaving.value = null
    leavingDelta.value = null
  }, props.duration * 0.7)

  const dir = dirOf(cur.delta)
  if (dir === 'flat') {
    flat.value = true
    doPulse()
  } else {
    const target = dir === 'up' ? 0 : 180
    if (flat.value) {
      // 从「水平短线」切回箭头：跳过翻转只做淡入淡出
      flat.value = false
      snap.value = true
      angle.value = target
      snapRaf = requestAnimationFrame(() => {
        snapRaf = requestAnimationFrame(() => (snap.value = false))
      })
    } else if (target !== angle.value) {
      // 直接换目标角度，CSS transition 会从当前角度继续转，天然支持中断
      angle.value = target
    } else {
      doPulse()
    }
  }
  doFlash()
}

function onMqChange(e: MediaQueryListEvent) {
  reduced.value = e.matches
}
onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  mq.addEventListener('change', onMqChange)
})
onBeforeUnmount(() => {
  clearTimeout(leavingTimer)
  clearTimeout(flashTimer)
  clearTimeout(pulseTimer)
  cancelAnimationFrame(snapRaf)
  cancelAnimationFrame(pulseRaf)
  mq?.removeEventListener('change', onMqChange)
})
<\/script>

<template>
  <button type="button" class="fx-sd" :style="capsuleStyle" :aria-label="ariaText" @click="next">
    <span class="fx-sd__num">
      <span class="fx-sd__sizer" aria-hidden="true">{{ hasData ? sizerValue : '—' }}</span>
      <template v-if="hasData">
        <span :key="\`in-\${tick}\`" class="fx-sd__swap fx-sd__swap--in" :style="numStyle" aria-hidden="true">{{ valueText }}</span>
        <span v-if="leaving !== null" :key="\`out-\${tick}\`" class="fx-sd__swap fx-sd__swap--out" :style="numStyle" aria-hidden="true">{{ leaving }}</span>
      </template>
    </span>
    <span v-if="hasData" class="fx-sd__arrow" :class="{ 'fx-sd__arrow--snap': snap, 'fx-sd__arrow--pulse': pulse }" aria-hidden="true">
      <span class="fx-sd__rotor" :style="rotorStyle">
        <span class="fx-sd__tri" :class="{ 'fx-sd__tri--on': !flat }"></span>
        <span class="fx-sd__bar" :class="{ 'fx-sd__bar--on': flat }"></span>
      </span>
    </span>
    <span v-if="showDelta && hasData" class="fx-sd__delta">
      <span class="fx-sd__sizer" aria-hidden="true">{{ sizerDelta }}</span>
      <span :key="\`din-\${tick}\`" class="fx-sd__swap fx-sd__swap--fadein" :style="deltaStyle" aria-hidden="true">{{ delta }}</span>
      <span v-if="leavingDelta !== null" :key="\`dout-\${tick}\`" class="fx-sd__swap fx-sd__swap--fadeout" :style="deltaStyle" aria-hidden="true">{{ leavingDelta }}</span>
    </span>
  </button>
</template>

<style scoped>
.fx-sd {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  max-width: 100%;
  padding: 14px 22px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition-property: background-color;
  transition-timing-function: ease-out;
}
.fx-sd:hover { border-color: color-mix(in srgb, var(--fx-ink, #16181d) 30%, var(--fx-line, #d9dce1)); }
.fx-sd:active { transform: scale(0.99); }
.fx-sd:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 3px; }
.fx-sd__num { position: relative; display: inline-block; font-size: 40px; font-weight: 700; line-height: 1.1; }
.fx-sd__delta { position: relative; display: inline-block; font-size: 18px; font-weight: 600; }
/* 隐藏的最长文本负责预留宽度 */
.fx-sd__sizer { visibility: hidden; }
.fx-sd__swap { position: absolute; inset: 0; white-space: nowrap; }
.fx-sd__swap--in { animation: fx-sd-in ease-out both; }
.fx-sd__swap--out { animation: fx-sd-out ease-out both; }
.fx-sd__swap--fadein { animation: fx-sd-fadein ease-out both; }
.fx-sd__swap--fadeout { animation: fx-sd-fadeout ease-out both; }
@keyframes fx-sd-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes fx-sd-out { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(-8px); } }
@keyframes fx-sd-fadein { from { opacity: 0; } to { opacity: 1; } }
@keyframes fx-sd-fadeout { from { opacity: 1; } to { opacity: 0; } }
.fx-sd__arrow { display: inline-flex; perspective: 600px; }
.fx-sd__arrow--pulse { animation: fx-sd-pulse 120ms ease-out; }
@keyframes fx-sd-pulse { 50% { transform: scale(1.06); } }
.fx-sd__rotor {
  position: relative;
  display: block;
  width: 20px;
  height: 16px;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-sd__arrow--snap .fx-sd__rotor { transition: none; }
/* 三角形转 180 度正好变成向下的箭头 */
.fx-sd__tri {
  position: absolute;
  left: 1px;
  top: 2px;
  width: 0;
  height: 0;
  border-left: 9px solid transparent;
  border-right: 9px solid transparent;
  border-bottom: 12px solid var(--fx-ink, #16181d);
  opacity: 0;
  transition: opacity 160ms ease-out;
}
.fx-sd__tri--on { opacity: 1; }
.fx-sd__bar {
  position: absolute;
  left: 2px;
  top: 7px;
  width: 16px;
  height: 3px;
  border-radius: 2px;
  background: var(--fx-ink, #16181d);
  opacity: 0;
  transition: opacity 160ms ease-out;
}
.fx-sd__bar--on { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .fx-sd__swap--in { animation-name: fx-sd-fadein; }
  .fx-sd__swap--out { animation-name: fx-sd-fadeout; }
  .fx-sd__rotor { transition: none; }
  .fx-sd__arrow--pulse { animation: none; }
}
</style>
`;export{e as default};