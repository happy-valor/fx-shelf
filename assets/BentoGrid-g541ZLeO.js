var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

interface CardItem {
  title: string
  desc?: string
  span: number
}

const props = withDefaults(
  defineProps<{
    /** 卡片数据，span 表示该卡片在网格中的基础占列数，用于形成大小不一的布局 */
    items?: CardItem[]
    /** 网格总列数，决定每行可容纳的基础宽度比例 */
    columns?: number
    /** 悬停卡片额外增加的宽度占当前行可用宽度的比例，数值越大让开越明显 */
    expand?: number
    /** 变宽、让开和恢复的动画时长，单位毫秒 */
    duration?: number
    /** 动画缓动曲线，用于控制卡片启动和停止时的运动手感 */
    easing?: string
  }>(),
  { items: () => [], columns: 4, expand: 0.18, duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
)

const GAP = 12

const probe = ref<HTMLElement>()
const width = ref(0)
const active = ref<{ r: number; i: number } | null>(null)
let ro: ResizeObserver | undefined
let frame = 0
// 高频 pointermove 只记录最后一次，rAF 里统一算命中
let pending: { r: number; x: number } | null = null

// 窄屏自动降列，一行卡片少了让位才不会有挤压感
const effCols = computed(() =>
  width.value > 0 && width.value < 320 ? 1 : width.value < 520 ? Math.min(props.columns, 2) : props.columns,
)

const rows = computed(() => {
  const cols = effCols.value
  const out: { it: CardItem; span: number }[][] = []
  let cur: { it: CardItem; span: number }[] = []
  let used = 0
  for (const it of props.items) {
    // span 非法按 1 列，超过总列数按独占一行，防止基础宽度为 0 或行内重叠
    const span = Math.min(Math.max(Math.round(it.span) || 1, 1), cols)
    if (used && used + span > cols) {
      out.push(cur)
      cur = []
      used = 0
    }
    cur.push({ it, span })
    used += span
    if (used >= cols) {
      out.push(cur)
      cur = []
      used = 0
    }
  }
  if (cur.length) out.push(cur)
  return out
})

// 基础布局每侧预留 Δ/2 余量，卡片宽度按 U-Δ 分摊；悬停时热卡片吃掉整份 Δ，
// 左右卡片只平移 Δ/2，热卡片右侧正好贴回容器边，全程不挤压内容也不溢出
function layout(r: number) {
  const row = rows.value[r]!
  const U = Math.max(0, width.value - GAP * (row.length - 1))
  const T = row.reduce((a, c) => a + c.span, 0)
  const e = Math.min(Math.max(props.expand, 0), 0.5)
  const d = U * e
  const w = row.map((c) => ((U - d) * c.span) / T)
  const hot = active.value?.r === r ? active.value.i : -1
  const xs: number[] = []
  let x = d / 2
  row.forEach((_, i) => {
    // 让位是一次性的侧向偏移：热卡片及左侧各移 -d/2（以中心变宽），右侧各移 +d/2，
    // 相邻卡片间距在静止和让位两种状态下都恰好保持 GAP，不会互相叠压
    const off = hot < 0 ? 0 : i <= hot ? -d / 2 : d / 2
    xs.push(x + off)
    x += w[i]! + GAP
  })
  return { xs, w, d, hot }
}

function cardStyle(r: number, i: number) {
  const g = layout(r)
  const w = g.w[i]! + (i === g.hot ? g.d : 0)
  return { transform: \`translateX(\${g.xs[i]!}px)\`, width: \`\${w}px\` }
}

// 命中区间含半个卡片间距，指针从一张划到另一张不会中途复位
function hit(r: number, x: number, g: ReturnType<typeof layout>) {
  for (let i = 0; i < g.xs.length; i++) {
    const right = g.xs[i]! + g.w[i]! + (i === g.hot ? g.d : 0)
    if (x >= g.xs[i]! - GAP / 2 && x <= right + GAP / 2) return i
  }
  return -1
}

function onMove(r: number, e: PointerEvent) {
  if (e.pointerType === 'touch') return
  pending = { r, x: e.clientX - (e.currentTarget as HTMLElement).getBoundingClientRect().left }
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    const p = pending
    if (!p) return
    const i = hit(p.r, p.x, layout(p.r))
    const cur = active.value
    if (i < 0) {
      if (cur?.r === p.r) active.value = null
    } else if (cur?.r !== p.r || cur.i !== i) {
      active.value = { r: p.r, i }
    }
  })
}

function onLeave(r: number) {
  pending = null
  if (active.value?.r === r) active.value = null
}

onMounted(() => {
  // 观察零高度探针而不是容器本身：卡片显隐会改变容器高度，反过来触发观察器形成回环
  ro = new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width)
    if (w !== width.value) width.value = w
  })
  ro.observe(probe.value!)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  ro?.disconnect()
})
<\/script>

<template>
  <div class="fx-bento" :style="{ '--fxd': \`\${duration}ms\`, '--fxe': easing }">
    <span ref="probe" class="fx-bento__probe" aria-hidden="true"></span>
    <div
      v-for="(row, r) in rows"
      v-show="width > 0"
      :key="r"
      class="fx-bento__row"
      role="list"
      @pointermove="onMove(r, $event)"
      @pointerleave="onLeave(r)"
    >
      <div
        v-for="(c, i) in row"
        :key="c.it.title + i"
        class="fx-bento__card"
        :class="{ 'fx-bento__card--hot': active?.r === r && active.i === i }"
        :style="cardStyle(r, i)"
        role="listitem"
      >
        <p class="fx-bento__title">{{ c.it.title }}</p>
        <p v-if="c.it.desc" class="fx-bento__desc">{{ c.it.desc }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-bento {
  width: 100%;
  max-width: 100%;
  color: var(--fx-ink, #16181d);
}
.fx-bento__probe {
  display: block;
  height: 0;
}
.fx-bento__row {
  position: relative;
  height: 96px;
  margin-bottom: 12px;
}
.fx-bento__row:last-child {
  margin-bottom: 0;
}
.fx-bento__card {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  box-sizing: border-box;
  padding: 14px 16px;
  /* 让位时卡片互相重叠，裁掉超出部分，文字不会画到别的卡片上 */
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  /* 卡片本身可点选文字、被屏幕阅读器读取；悬停让位只跟随指针，不做键盘触发 */
  cursor: default;
  transition-property: transform, width, border-color, box-shadow;
  transition-duration: var(--fxd, 320ms);
  transition-timing-function: var(--fxe, cubic-bezier(0.2, 0.8, 0.2, 1));
}
.fx-bento__card--hot {
  border-color: var(--fx-accent, #e5482d);
  box-shadow: 0 8px 20px rgb(0 0 0 / 0.14);
  z-index: 2;
}
.fx-bento__title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}
.fx-bento__desc {
  margin: 4px 0 0;
  font-size: 13px;
  /* 次要文字用文字色调淡，不用 --fx-line */
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .fx-bento__card {
    transition: none;
  }
}
</style>
`;export{e as default};