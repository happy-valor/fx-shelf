var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 多组数据，每组是一个数字数组；点击切换时按数组顺序循环 */
    datasets?: number[][]
    /** 每个柱位底部的标签文字 */
    labels?: string[]
    /** 单次切换动画时长，单位毫秒 */
    duration?: number
    /** 柱高比例的最大值；为 0 时按当前数据最大值自动计算 */
    maxValue?: number
    /** 挂载时柱子从左到右依次开始的延迟，单位毫秒 */
    stagger?: number
  }>(),
  {
    datasets: () => [[12, 18, 9, 24, 16, 21], [8, 14, 22, 10, 19, 17], [15, 11, 20, 23, 12, 18]],
    labels: () => ['周一', '周二', '周三', '周四', '周五', '周六'],
    duration: 520,
    maxValue: 0,
    stagger: 40,
  },
)

const index = ref(0)
// 槽位按所有数据里最多的柱数预留，柱数不同时多的降到 0、新的从 0 升起
const slots = computed(() => {
  const n = props.datasets.reduce((m, d) => Math.max(m, d.length), 0)
  return Array.from({ length: n }, (_, i) => i)
})

// 负数按 0 处理，短于槽位补 0
function valuesOf(i: number): number[] {
  const src = props.datasets[i] ?? []
  return slots.value.map((j) => Math.max(0, src[j] ?? 0))
}
// 这一组没有的柱位收成 0 宽，剩下的柱子铺满
function presence(i: number): number[] {
  return slots.value.map((j) => (j < (props.datasets[i]?.length ?? 0) ? 1 : 0))
}
function scaleOf(vals: number[]): number {
  if (props.maxValue > 0) return props.maxValue
  return Math.max(1, ...vals)
}

// shown / shownScale 都是动画中间值，柱高和数值每帧从它们算出来，天然同步
const shown = ref<number[]>([])
const shownAlpha = ref<number[]>([])
const shownScale = ref(1)
let raf = 0

// cubic-bezier(0.22, 1, 0.36, 1)，数值插值和柱高共用同一条进度
function ease(x: number): number {
  const bez = (t: number, a: number, b: number) =>
    3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
  let lo = 0, hi = 1, t = x
  for (let k = 0; k < 20; k++) {
    t = (lo + hi) / 2
    if (bez(t, 0.22, 0.36) < x) lo = t
    else hi = t
  }
  return bez(t, 1, 1)
}

function animate(to: number[], staggered: boolean) {
  cancelAnimationFrame(raf)
  const toScale = scaleOf(to)
  const from = shown.value
  const fromScale = shownScale.value
  const fromA = shownAlpha.value
  const toA = presence(index.value)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || props.duration <= 0) {
    shown.value = to
    shownAlpha.value = toA
    shownScale.value = toScale
    return
  }
  // 挂载时每根柱子依次晚 stagger 开始，最后一根仍在 duration 内结束
  const span = staggered ? Math.max(props.duration - (to.length - 1) * props.stagger, 80) : props.duration
  const t0 = performance.now()
  const tick = (now: number) => {
    let running = false, e0 = 0
    const v: number[] = [], a: number[] = []
    for (const i of slots.value) {
      const delay = staggered ? i * props.stagger : 0
      const p = Math.min(1, Math.max(0, (now - t0 - delay) / span))
      const e = ease(p)
      if (p < 1) running = true
      if (i === 0) e0 = e
      const f = from[i] ?? 0
      v.push(f + ((to[i] ?? 0) - f) * e)
      const fa = fromA[i] ?? 0
      a.push(fa + ((toA[i] ?? 0) - fa) * e)
    }
    shown.value = v
    shownAlpha.value = a
    // 量程也一起插值，换组数据时柱子从画面上的当前高度接着走，不跳变
    shownScale.value = fromScale + (toScale - fromScale) * e0
    if (running) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

const empty = computed(() => !valuesOf(index.value).some((v) => v > 0))
function pct(i: number): number {
  return Math.min(100, ((shown.value[i] ?? 0) / shownScale.value) * 100)
}
function fmt(v: number): string {
  const n = Math.round(v)
  // 大数收成 1.2k，柱顶标签不换行也不溢出
  return n >= 1000 ? (n / 1000).toFixed(1).replace(/\\.0$/, '') + 'k' : String(n)
}
function show(i: number) {
  index.value = i
  animate(valuesOf(i), false)
}

watch(() => props.datasets, () => animate(valuesOf(index.value), false))
onMounted(() => {
  shownAlpha.value = presence(index.value)
  animate(valuesOf(index.value), true)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))

defineExpose({ show })
<\/script>

<template>
  <div class="fx-bcg">
    <div class="fx-bcg__plot">
      <i v-for="q in 3" :key="q" class="fx-bcg__grid" :style="{ top: \`\${q * 25}%\` }" aria-hidden="true" />
      <span v-if="empty" class="fx-bcg__empty">暂无数据</span>
      <div v-for="i in slots" :key="i" class="fx-bcg__slot" :style="{ flexGrow: shownAlpha[i] ?? 0, opacity: shownAlpha[i] ?? 0 }" aria-hidden="true">
        <span class="fx-bcg__bar" :style="{ height: \`\${pct(i)}%\` }" />
        <span class="fx-bcg__num" :style="{ bottom: \`calc(\${pct(i)}% + 5px)\` }">{{ fmt(shown[i] ?? 0) }}</span>
      </div>
    </div>
    <div class="fx-bcg__labels" aria-hidden="true">
      <span v-for="i in slots" :key="i" :style="{ flexGrow: shownAlpha[i] ?? 0, opacity: shownAlpha[i] ?? 0 }">{{ labels[i] ?? '' }}</span>
    </div>
  </div>
</template>

<style scoped>
.fx-bcg {
  width: 100%;
  max-width: 100%;
}
.fx-bcg__plot {
  position: relative;
  display: flex;
  height: 150px;
  padding-top: 22px;
  background: var(--fx-surface, #fff);
  border-bottom: 2px solid var(--fx-line, #d9dce1);
}
.fx-bcg__grid {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--fx-line, #d9dce1);
  opacity: 0.55;
}
.fx-bcg__empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.fx-bcg__slot {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
}
.fx-bcg__bar {
  position: absolute;
  bottom: 0;
  left: 18%;
  right: 18%;
  background: var(--fx-accent, #e5482d);
  border-radius: 5px 5px 0 0;
}
.fx-bcg__num {
  position: absolute;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--fx-ink, #16181d);
}
.fx-bcg__labels {
  display: flex;
  margin-top: 6px;
  font-size: 11px;
  color: var(--fx-ink, #16181d);
}
.fx-bcg__labels span {
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-align: center;
}
@media (prefers-reduced-motion: reduce) {
  .fx-bcg__bar,
  .fx-bcg__num {
    transition: none;
  }
}
</style>
`;export{e as default};