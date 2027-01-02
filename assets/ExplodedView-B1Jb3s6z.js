var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 零件层数，小于 3 自动提升到 3，奇数时中心零件保持中轴 */
    parts?: number
    /** 最大爆炸位移，单位 px；爆炸后相邻零件中心距至少为它的 0.35 倍 */
    explodeDistance?: number
    /** 逐级延迟，范围 0 到 0.35；外端零件先散开，越靠近中心越晚 */
    stagger?: number
    /** 滚动行程倍数，范围 1.2 到 3；小于 1.2 时拆解行程为 0，产品图保持组装 */
    scrollRange?: number
  }>(),
  { parts: 5, explodeDistance: 120, stagger: 0.18, scrollRange: 1.8 },
)

const root = ref<HTMLDivElement>()
const inner = ref<HTMLSpanElement>()
const partEls: HTMLElement[] = []

// 组装态沿中轴首尾相接的各零件尺寸（宽、高）
const SIZE: Record<string, [number, number]> = {
  hood: [56, 18], lens: [72, 18], barrel: [88, 34], sensor: [58, 18], rear: [76, 18],
}

const count = computed(() => Math.max(3, Math.round(props.parts)))

const layout = computed(() => {
  const n = count.value
  const scale = n > 7 ? 7 / n : 1 // parts 大于 7 时压缩零件高度，保证边缘不重叠
  const bar = Math.floor((n - 1) / 2)
  const maxD = (n - 1) / 2
  const role = (i: number) =>
    i === 0 ? 'hood' : i === n - 1 ? 'rear' : i === bar ? 'barrel' : i === n - 2 ? 'sensor' : 'lens'
  const hs = Array.from({ length: n }, (_, i) => SIZE[role(i)]![1] * scale)
  let acc = -hs.reduce((s, h) => s + h, 0) / 2
  return hs.map((hh, i) => {
    const d = i - maxD
    const y = (acc += hh / 2)
    acc += hh / 2
    // 0.85 次幂让 5 层时中心两层正好落在 ±0.55 倍行程，符合规格给的默认系数
    return { role: role(i), w: SIZE[role(i)]![0], h: hh, y, coef: Math.sign(d) * Math.pow(Math.abs(d) / maxD, 0.85), order: maxD - Math.abs(d) }
  })
})

// scrollRange 不足 1.2 时行程为 0，零件不会散开
const trackMult = computed(() => (props.scrollRange < 1.2 ? 0 : Math.min(3, props.scrollRange) - 1))
// 爆炸后相邻零件中心距至少 0.35 倍位移：层数多时按比例拉开总行程
const travel = computed(() => props.explodeDistance * Math.max(1, ((count.value - 1) * 0.35) / 2))
// 舞台高度随行程生长，零件散到最大位移后连同阴影仍在舞台内
const stageH = computed(() => Math.max(220, Math.round(travel.value * 2 + 140)))

let target = 0
let shown = 0
let maxScroll = 0
let raf = 0
let mql: MediaQueryList | null = null

function apply() {
  const reduced = mql?.matches ?? false
  const s = Math.min(0.35, Math.max(0, props.stagger))
  const list = layout.value
  // 分母兜底：stagger 与层数的组合可能让中心零件的窗口关闭
  const denom = Math.max(0.1, 1 - ((list.length - 1) / 2) * s)
  const tr = travel.value
  const side = Math.min(6, props.explodeDistance * 0.05)
  for (let i = 0; i < list.length; i++) {
    const p = list[i]!
    const el = partEls[i]
    if (!el) continue
    const lp = Math.min(1, Math.max(0, (shown - p.order * s) / denom))
    // 位移用三次曲线：前半段缓慢离开、后半段快速拉开；减弱动态下退回线性并取消错层
    const t = reduced ? lp : lp * lp * lp
    const x = reduced || lp === 0 ? 0 : (i % 2 ? side : -side) * lp
    el.style.transform = \`translate(calc(-50% + \${x.toFixed(2)}px), \${(p.y + p.coef * tr * t).toFixed(2)}px)\`
    // 阴影随拆解加深推远
    const a = reduced ? 10 : 10 + 8 * lp
    el.style.boxShadow = \`0 \${reduced ? 2 : 2 + 6 * lp}px \${reduced ? 4 : 4 + 14 * lp}px color-mix(in srgb, var(--fx-ink, #16181d) \${a}%, transparent)\`
  }
  if (inner.value) inner.value.style.opacity = String(Math.min(1, Math.max(0, shown * 2.5)))
}

// 滚动高频，逐帧合并；阻尼 0.12 让快速滚动时零件平滑跟随而不是跳变
function tick() {
  raf = 0
  const d = target - shown
  if (Math.abs(d) < 0.001) shown = target
  else {
    shown += d * 0.12
    raf = requestAnimationFrame(tick)
  }
  apply()
}

function onScroll() {
  const el = root.value
  if (!el) return
  target = maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollTop / maxScroll)) : 0
  // 减弱动态时取消阻尼，progress 直接跟滚动走
  if (mql?.matches) {
    shown = target
    apply()
    return
  }
  if (!raf) raf = requestAnimationFrame(tick)
}

function measure() {
  const el = root.value
  if (!el) return
  maxScroll = el.scrollHeight - el.clientHeight
  onScroll()
}

function setPart(el: unknown, i: number) {
  if (el instanceof HTMLElement) partEls[i] = el
}

onMounted(() => {
  const el = root.value!
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  mql.addEventListener('change', measure)
  el.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', measure)
  measure()
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  mql?.removeEventListener('change', measure)
  mql = null
  window.removeEventListener('resize', measure)
  root.value?.removeEventListener('scroll', onScroll)
})

watch([layout, trackMult, stageH], () => {
  // 参数改变后重排：等模板换好节点，再按当前拆解程度落位
  requestAnimationFrame(measure)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-ev"
    tabindex="0"
    :style="{ height: \`\${stageH}px\` }"
    aria-label="镜头结构爆炸视图：向下滚动散开零件，向上滚回装"
  >
    <div class="fx-ev__stage">
      <span class="fx-ev__axis" aria-hidden="true"></span>
      <!-- 强调色只画这里的内部结构标记，零件本身全用文字色调深浅 -->
      <span ref="inner" class="fx-ev__inner" aria-hidden="true"></span>
      <span
        v-for="(p, i) in layout"
        :key="i"
        :ref="(el) => setPart(el, i)"
        class="fx-ev__part"
        :class="\`fx-ev__part--\${p.role}\`"
        :style="{ width: \`\${p.w}px\`, height: \`\${p.h}px\`, transform: \`translate(-50%, \${p.y}px)\` }"
        aria-hidden="true"
      ></span>
    </div>
    <div class="fx-ev__track" :style="{ height: \`\${trackMult * 100}%\` }" aria-hidden="true"></div>
  </div>
</template>

<style scoped>
.fx-ev {
  --tick: repeating-linear-gradient(to right, color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent) 0 2px, transparent 2px 6px);
  position: relative;
  width: min(420px, 100%);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  border-radius: 14px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff));
  color: var(--fx-ink, #16181d);
}
.fx-ev::-webkit-scrollbar { display: none; }
.fx-ev:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: -2px; }
.fx-ev__stage { position: sticky; top: 0; height: 100%; }
.fx-ev__axis {
  position: absolute; top: 8%; bottom: 8%; left: 50%; width: 1px;
  background: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--fx-ink, #16181d) 16%, transparent) 0 4px, transparent 4px 9px);
}
/* 内部结构标记：强调色细环加十字刻度线，只在爆炸中段显形 */
.fx-ev__inner {
  position: absolute; top: 50%; left: 50%; width: 88px; height: 88px; margin: -44px 0 0 -44px;
  border: 1px solid color-mix(in srgb, var(--fx-accent, #e5482d) 75%, transparent);
  border-radius: 50%; opacity: 0;
}
.fx-ev__inner::before, .fx-ev__inner::after {
  content: ''; position: absolute;
  background: repeating-linear-gradient(to right, color-mix(in srgb, var(--fx-accent, #e5482d) 55%, transparent) 0 5px, transparent 5px 10px);
}
.fx-ev__inner::before {
  top: -9px; bottom: -9px; left: 50%; width: 1px;
  background: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--fx-accent, #e5482d) 55%, transparent) 0 5px, transparent 5px 10px);
}
.fx-ev__inner::after { top: 50%; left: -9px; right: -9px; height: 1px; }
.fx-ev__part {
  position: absolute; top: 50%; left: 50%; box-sizing: border-box;
  background: var(--fx-surface, #fff);
  border: 1.5px solid color-mix(in srgb, var(--fx-ink, #16181d) 72%, var(--fx-surface, #fff));
}
.fx-ev__part--hood { border-radius: 12px 12px 5px 5px; }
.fx-ev__part--hood::after { content: ''; position: absolute; top: 3px; left: 12px; right: 12px; height: 4px; background: var(--tick); }
.fx-ev__part--lens {
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--fx-ink, #16181d) 16%, var(--fx-surface, #fff)) 0 32%, var(--fx-surface, #fff) 64%);
}
.fx-ev__part--lens::before {
  content: ''; position: absolute; inset: 4px; border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 42%, transparent);
}
/* 镜筒保持半透明线条轮廓，内缘画一圈对焦刻度 */
.fx-ev__part--barrel {
  border-radius: 7px;
  border-color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, var(--fx-surface, #fff));
  background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff));
}
.fx-ev__part--barrel::after {
  content: ''; position: absolute; bottom: 4px; left: 9px; right: 9px; height: 5px;
  border-top: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent); background: var(--tick);
}
.fx-ev__part--sensor {
  border-radius: 5px; background: color-mix(in srgb, var(--fx-ink, #16181d) 9%, var(--fx-surface, #fff));
}
.fx-ev__part--sensor::before {
  content: ''; position: absolute; inset: auto 9px 3px; height: 4px;
  background: repeating-linear-gradient(to right, color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent) 0 3px, transparent 3px 8px);
}
.fx-ev__part--rear { border-radius: 5px 5px 12px 12px; }
.fx-ev__part--rear::before {
  content: ''; position: absolute; top: 50%; left: 50%; width: 32px; height: 10px; margin: -5px 0 0 -16px;
  border: 1px dashed color-mix(in srgb, var(--fx-ink, #16181d) 40%, transparent); border-radius: 50%;
}
.fx-ev__track { width: 1px; }
</style>
`;export{e as default};