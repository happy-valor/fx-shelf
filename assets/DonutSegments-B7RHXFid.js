var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 分段数据，按 value 计算占比和角度 */
    segments?: { label: string; value: number }[]
    /** 圆环基础环宽，单位 px */
    thickness?: number
    /** 悬停分段沿半径向外推出的距离，单位 px */
    hoverOffset?: number
    /** 分段之间的留白角度，单位度 */
    gapAngle?: number
  }>(),
  {
    segments: () => [
      { label: '直接访问', value: 42 },
      { label: '搜索', value: 28 },
      { label: '推荐', value: 18 },
      { label: '广告', value: 12 },
    ],
    thickness: 20,
    hoverOffset: 12,
    gapAngle: 4,
  },
)

const C = 100 // viewBox 中心；画布统一按 200×200 的坐标系画
const rad = (d: number) => (d * Math.PI) / 180

// 推出后分段会外移 hoverOffset，半径从 viewBox 边缘里倒扣出来，保证推出后不被裁掉
const r = computed(() => Math.max(10, C - props.hoverOffset - props.thickness / 2 - 2))

// value 为 0 的分段不画也不给热区；每段同时算出可见弧、透明热区弧和推出方向
const segs = computed(() => {
  const list = props.segments.filter((s) => s.value > 0)
  const sum = list.reduce((a, s) => a + s.value, 0)
  if (!sum) return []
  let cum = 0
  return list.map((s, i) => {
    const sweep = (s.value / sum) * 360
    const mid = -90 + cum + sweep / 2 // 12 点起顺时针
    cum += sweep
    const gap = list.length > 1 ? Math.min(props.gapAngle / 2, sweep * 0.25) : 0
    // 角度过小的分段热区补到至少 12°，否则鼠标很难命中
    const hitHalf = Math.max(sweep / 2, 6)
    const arc = (a0: number, a1: number) => {
      if (a1 - a0 >= 359.9) {
        return \`M \${C} \${C - r.value} A \${r.value} \${r.value} 0 1 1 \${C} \${C + r.value} A \${r.value} \${r.value} 0 1 1 \${C} \${C - r.value}\`
      }
      const p = (a: number) => \`\${C + r.value * Math.cos(rad(a))} \${C + r.value * Math.sin(rad(a))}\`
      return \`M \${p(a0)} A \${r.value} \${r.value} 0 \${a1 - a0 > 180 ? 1 : 0} 1 \${p(a1)}\`
    }
    return {
      label: s.label,
      pct: (s.value / sum) * 100,
      alt: i % 2 === 1,
      d: arc(mid - sweep / 2 + gap, mid + sweep / 2 - gap),
      dHit: arc(mid - hitHalf, mid + hitHalf),
      dx: Math.cos(rad(mid)) * props.hoverOffset,
      dy: Math.sin(rad(mid)) * props.hoverOffset,
    }
  })
})

const total = computed(() => props.segments.reduce((a, s) => a + Math.max(0, s.value), 0))
const active = ref(-1)
const centerLabel = computed(() =>
  total.value <= 0 ? '无数据' : active.value >= 0 ? segs.value[active.value]!.label : '总计',
)

// 占比数字单独补间，和分段推出同时发生；连续切换时从当前实时数字续走
const shownPct = ref(100)
let frame = 0

function tweenTo(to: number) {
  cancelAnimationFrame(frame)
  const from = shownPct.value
  if (to === from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    shownPct.value = to
    return
  }
  const t0 = performance.now()
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / 240)
    shownPct.value = from + (to - from) * (1 - Math.pow(1 - p, 3))
    if (p < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}

watch(active, (i) => tweenTo(i >= 0 ? segs.value[i]!.pct : 100))
onBeforeUnmount(() => cancelAnimationFrame(frame))

function onEnter(i: number, e: PointerEvent) {
  if (e.pointerType !== 'touch') active.value = i
}
function onLeave(e: PointerEvent) {
  // 触屏没有 hover，离开不撤销点按激活的段
  if (e.pointerType !== 'touch') active.value = -1
}
function onTap(i: number, e: PointerEvent) {
  if (e.pointerType === 'touch') active.value = active.value === i ? -1 : i
}

const ariaText = computed(() =>
  segs.value.length
    ? segs.value.map((s) => \`\${s.label} \${Math.round(s.pct)}%\`).join('，')
    : '无数据',
)
<\/script>

<template>
  <div class="fx-ds" role="img" :aria-label="ariaText">
    <svg class="fx-ds__svg" viewBox="0 0 200 200" aria-hidden="true" @pointerleave="onLeave">
      <circle class="fx-ds__track" :cx="C" :cy="C" :r="r" :stroke-width="thickness" fill="none" />
      <path
        v-for="(s, i) in segs"
        :key="\`v-\${s.label}-\${i}\`"
        class="fx-ds__seg"
        :class="{ 'fx-ds__seg--alt': s.alt, 'is-active': active === i, 'is-dim': active >= 0 && active !== i }"
        :d="s.d"
        :style="{
          strokeWidth: \`\${thickness + (active === i ? 2 : 0)}px\`,
          transform: active === i ? \`translate(\${s.dx}px, \${s.dy}px)\` : 'translate(0px, 0px)',
        }"
        fill="none"
      />
      <path
        v-for="(s, i) in segs"
        :key="\`h-\${s.label}-\${i}\`"
        class="fx-ds__hit"
        :d="s.dHit"
        :stroke-width="thickness + hoverOffset * 2 + 8"
        fill="none"
        @pointerenter="onEnter(i, $event)"
        @pointerdown="onTap(i, $event)"
      />
    </svg>
    <div class="fx-ds__center">
      <div class="fx-ds__slot">
        <Transition name="fx-ds-c">
          <span class="fx-ds__label" :key="centerLabel">{{ centerLabel }}</span>
        </Transition>
      </div>
      <span v-if="total > 0" class="fx-ds__pct">{{ Math.round(shownPct) }}%</span>
    </div>
  </div>
</template>

<style scoped>
.fx-ds {
  position: relative;
  width: 200px;
  max-width: 100%;
}
.fx-ds__svg {
  display: block;
  width: 100%;
  height: auto;
}
.fx-ds__track {
  stroke: var(--fx-line, #d9dce1);
}
.fx-ds__seg {
  stroke: color-mix(in srgb, var(--fx-ink, #16181d) 70%, var(--fx-surface, #fff));
  /* 回弹方向：非激活态上的过渡管「离开」，260ms 带过冲 */
  transition:
    transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1),
    stroke-width 260ms cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 220ms ease;
}
.fx-ds__seg--alt {
  stroke: var(--fx-line, #d9dce1);
}
.fx-ds__seg.is-active {
  stroke: var(--fx-accent, #e5482d);
  /* 激活态上的过渡管「进入」，220ms 快进 */
  transition:
    transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
    stroke-width 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 220ms ease;
}
.fx-ds__seg.is-dim {
  opacity: 0.45;
}
.fx-ds__hit {
  stroke: transparent;
  cursor: pointer;
}
.fx-ds__center {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  gap: 2px;
  text-align: center;
  pointer-events: none;
}
.fx-ds__slot {
  position: relative;
  height: 1.2em;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-ds__label {
  position: absolute;
  inset: 0;
}
.fx-ds__pct {
  color: var(--fx-ink, #16181d);
  font-size: 26px;
  font-weight: 650;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.fx-ds-c-enter-active {
  transition:
    opacity 180ms ease,
    transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-ds-c-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.fx-ds-c-leave-active {
  transition:
    opacity 120ms ease,
    transform 120ms ease;
}
.fx-ds-c-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
@media (prefers-reduced-motion: reduce) {
  .fx-ds__seg,
  .fx-ds-c-enter-active,
  .fx-ds-c-leave-active {
    transition: none;
  }
  .fx-ds-c-enter-from,
  .fx-ds-c-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
`;export{e as default};