var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// 透传的 data-fx-target 落在某一天上：整块的正中间是两个月之间的空隙，点了没反应
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** 换月时月份横向滑入滑出的时长，单位毫秒 */
    slideDuration?: number
    /** 日期范围高亮从起点扩展到终点的总时长，单位毫秒 */
    fillDuration?: number
    /** 相邻日期格高亮之间的延迟，单位毫秒 */
    fillStagger?: number
    /** 换月滑动和范围高亮扩展使用的缓动曲线 */
    easing?: string
  }>(),
  { slideDuration: 360, fillDuration: 240, fillStagger: 16, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
)

interface Day {
  iso: string
  num: number
  dim: boolean
}

const WD = ['一', '二', '三', '四', '五', '六', '日']
const now = new Date()

// 月索引按"距当月的偏移"计数，跨年不特判
function monthOf(base: number) {
  return new Date(now.getFullYear(), now.getMonth() + base, 1)
}
function daysOf(base: number): Day[] {
  const d = monthOf(base)
  const p = (n: number) => String(n).padStart(2, '0')
  const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  const list: Day[] = []
  for (let i = 0; i < (d.getDay() + 6) % 7; i++) list.push({ iso: '', num: 0, dim: true })
  for (let i = 1; i <= dim; i++) list.push({ iso: \`\${d.getFullYear()}-\${p(d.getMonth() + 1)}-\${p(i)}\`, num: i, dim: false })
  while (list.length % 7) list.push({ iso: '', num: 0, dim: true })
  return list
}
const titleOf = (base: number) => {
  const d = monthOf(base)
  return \`\${d.getFullYear()}年\${d.getMonth() + 1}月\`
}

const monthIdx = ref(0)
const dir = ref(1)
const moved = ref(false)
const start = ref('')
const end = ref('')
// 换月进行中忽略新的换月点击，避免月份重叠；日期选择即时响应不受滑动影响
const sliding = ref(false)
let slideTimer = 0

// 渲染 4 列：滑动的起点（上一视图）和终点都在渲染内，换月画面不跳
const cols = computed(() => [monthIdx.value - 1, monthIdx.value, monthIdx.value + 1, monthIdx.value + 2])
const from = computed(() => (start.value < end.value ? start.value : end.value))
const to = computed(() => (start.value < end.value ? end.value : start.value))
const inRange = (day: Day) => !!end.value && !day.dim && day.iso >= from.value && day.iso <= to.value
// 范围是连续日期，逐格延迟直接用日期差，跨月跨格都连续
const posIn = (day: Day) => (inRange(day) ? (Date.parse(day.iso) - Date.parse(from.value)) / 864e5 : -1)

function pick(day: Day) {
  if (!day.iso) return
  // 已有完整范围时再点（范围内外都一样）：该日期成为新起点、旧终点清除；
  // 只有起点时再点即定终点，终点早于起点由 from/to 自动交换
  if (!start.value || end.value) {
    start.value = day.iso
    end.value = ''
  } else {
    end.value = day.iso
  }
}

// 终点变化时重建高亮带，让逐格扩展动画从头播
const rangeKey = computed(() => \`\${start.value}|\${end.value}\`)

function step(delta: number) {
  if (sliding.value) return
  dir.value = delta
  monthIdx.value += delta
  moved.value = true
  sliding.value = true
  clearTimeout(slideTimer)
  slideTimer = window.setTimeout(() => (sliding.value = false), props.slideDuration)
}

onBeforeUnmount(() => clearTimeout(slideTimer))
<\/script>

<template>
  <div
    class="fx-crs"
    :class="{ 'fx-crs--moved': moved }"
    :style="{ '--fx-crs-ease': easing, '--fx-crs-slide': slideDuration + 'ms', '--fx-crs-fill': fillDuration + 'ms', '--fx-crs-stagger': fillStagger + 'ms' }"
  >
    <div class="fx-crs__nav">
      <button type="button" class="fx-crs__arrow" aria-label="上一月" @click="step(-1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg>
      </button>
      <button type="button" class="fx-crs__arrow" aria-label="下一月" @click="step(1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>

    <div class="fx-crs__window">
      <div :key="monthIdx" class="fx-crs__strip" :class="dir > 0 ? 'fx-crs__strip--fwd' : 'fx-crs__strip--back'">
        <section v-for="(b, k) in cols" :key="b" class="fx-crs__month" :aria-hidden="k === 0 || k === 3">
          <h3 class="fx-crs__title">{{ titleOf(b) }}</h3>
          <div class="fx-crs__week" aria-hidden="true"><span v-for="w in WD" :key="w">{{ w }}</span></div>
          <div class="fx-crs__grid">
            <button
              v-for="(day, i) in daysOf(b)"
              :key="i"
              type="button"
              v-bind="k === 1 && !day.dim && day.num === 12 ? $attrs : {}"
              class="fx-crs__cell"
              :class="{ 'fx-crs__cell--dim': day.dim, 'fx-crs__cell--cap': !day.dim && (day.iso === start || day.iso === end) }"
              :tabindex="day.dim || k === 0 || k === 3 ? -1 : 0"
              :aria-label="day.dim ? undefined : titleOf(b) + day.num + '日'"
              @click="pick(day)"
            >
              <span
                v-if="inRange(day)"
                :key="rangeKey"
                class="fx-crs__band"
                :class="{ 'fx-crs__band--head': day.iso === from, 'fx-crs__band--tail': day.iso === to && from !== to }"
                :style="{ '--fx-crs-i': posIn(day) }"
                aria-hidden="true"
              ></span>
              <span class="fx-crs__dot" aria-hidden="true">{{ day.dim ? '' : day.num }}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* min-width:0 逐层传下去：4 列月历的固有宽度会把网格撑破，靠它把 1fr 轨压回可用宽 */
.fx-crs { position: relative; width: 100%; min-width: 0; color: var(--fx-ink, #16181d); }
/* 箭头分居标题两侧（整行两端），不压住月份标题 */
.fx-crs__nav { position: absolute; top: 0; left: 0; right: 0; z-index: 2; display: flex; justify-content: space-between; pointer-events: none; }
.fx-crs__arrow {
  pointer-events: auto;
  width: 28px; height: 28px; display: grid; place-items: center; padding: 0;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px;
  background: var(--fx-surface, #fff); cursor: pointer;
  transition: background-color 0.15s ease;
}
.fx-crs__arrow svg {
  width: 15px; height: 15px; fill: none;
  /* 描边用文字色：--fx-line 太淡，图标看不见 */
  stroke: var(--fx-ink, #16181d); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
}
.fx-crs__arrow:hover { background: color-mix(in oklab, var(--fx-ink, #16181d) 8%, var(--fx-surface, #fff)); }
.fx-crs__arrow:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-crs__window { overflow: hidden; min-width: 0; }
/* 4 列无间隙、窗口宽 = 2 列：静止时 translateX(-25%) 露中间两列，换月位移正好一列宽；
   月份左右各留 9px，两个月的数字才不会连成一行 */
.fx-crs__strip {
  width: 200%; display: grid; grid-template-columns: repeat(4, 1fr);
  transform: translateX(-25%);
}
.fx-crs--moved .fx-crs__strip--fwd { animation: fx-crs-fwd var(--fx-crs-slide, 360ms) var(--fx-crs-ease, ease) both; }
.fx-crs--moved .fx-crs__strip--back { animation: fx-crs-back var(--fx-crs-slide, 360ms) var(--fx-crs-ease, ease) both; }
@keyframes fx-crs-fwd { from { transform: translateX(0); } to { transform: translateX(-25%); } }
@keyframes fx-crs-back { from { transform: translateX(-50%); } to { transform: translateX(-25%); } }
.fx-crs__title { margin: 0 0 5px; font-size: 14px; font-weight: 600; text-align: center; }
/* 可见的右列是第 3 列，标题让开右侧箭头 */
.fx-crs__month:nth-child(3) .fx-crs__title { padding-right: 30px; }
.fx-crs--moved .fx-crs__title { animation: fx-crs-title var(--fx-crs-slide, 360ms) var(--fx-crs-ease, ease) both; }
@keyframes fx-crs-title { from { opacity: 0; transform: translateX(10px); } to { opacity: 1; transform: none; } }
.fx-crs__week, .fx-crs__grid { display: grid; grid-template-columns: repeat(7, 1fr); }
.fx-crs__week { margin-bottom: 3px; }
.fx-crs__week span { font-size: 11px; text-align: center; color: color-mix(in oklab, var(--fx-ink, #16181d) 60%, transparent); }
.fx-crs__month { min-width: 0; padding-inline: 9px; }
.fx-crs__cell {
  position: relative; min-width: 0; aspect-ratio: 1; padding: 1px; border: 0;
  background: transparent; color: inherit; font: inherit; cursor: pointer;
}
.fx-crs__cell--dim { cursor: default; }
.fx-crs__dot {
  position: relative; z-index: 1; display: grid; place-items: center;
  width: 100%; height: 100%; border-radius: 7px; font-size: 13px; font-variant-numeric: tabular-nums;
}
.fx-crs__cell--dim .fx-crs__dot { color: color-mix(in oklab, var(--fx-ink, #16181d) 30%, transparent); }
/* 高亮带铺满整格宽：相邻格的带首尾相接，跨月、换月时都连续 */
.fx-crs__band {
  position: absolute; inset: 22% 1px;
  background: color-mix(in oklab, var(--fx-accent, #e5482d) 22%, transparent);
  animation: fx-crs-fill var(--fx-crs-fill, 240ms) var(--fx-crs-ease, ease) both;
  animation-delay: calc(var(--fx-crs-i, 0) * var(--fx-crs-stagger, 16ms));
}
@keyframes fx-crs-fill { from { opacity: 0; } to { opacity: 1; } }
/* 起点格只向右延伸、终点格只向左延伸，带子不伸出胶囊圆弧 */
.fx-crs__band--head { inset: 22% 1px 22% 50%; }
.fx-crs__band--tail { inset: 22% 50% 22% 1px; }
.fx-crs__cell--cap .fx-crs__dot { background: var(--fx-accent, #e5482d); color: var(--fx-surface, #fff); font-weight: 600; }
.fx-crs__cell:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: -2px; border-radius: 7px; }
@media (prefers-reduced-motion: reduce) {
  .fx-crs__strip, .fx-crs__title, .fx-crs__band { animation: none; }
}
</style>
`;export{e as default};