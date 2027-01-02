var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

// 让外面传的 data-fx-target 落在真正要点的省略号按钮上，而不是整条 nav
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** 层级文字，最后一项是当前项 */
    items: string[]
    /** 折叠时最多显示几级，包含首项和末项 */
    maxVisible?: number
    /** 展开或收起动画时长，单位毫秒 */
    expandDuration?: number
    /** 折叠态省略号按钮文字 */
    ellipsisLabel?: string
    /** 展开态收起按钮文字 */
    collapseLabel?: string
  }>(),
  { maxVisible: 4, expandDuration: 280, ellipsisLabel: '…', collapseLabel: '收起' },
)

// 折叠态保留首项、省略号和尾部 maxVisible-2 级，中间那些是「隐藏层级」
const hasMiddle = computed(() => props.items.length > props.maxVisible)
const isMiddle = (i: number) => hasMiddle.value && i > 0 && i <= props.items.length - props.maxVisible + 1

const rootEl = ref<HTMLElement>()
const ellEl = ref<HTMLButtonElement>()
const colEl = ref<HTMLButtonElement>()
const cells: (HTMLElement | null)[] = []
const cellRef = (i: number) => (el: unknown) => (cells[i] = el as HTMLElement | null)

const expanded = ref(false)
// 收起动画期间隐藏层级还要播「向省略号聚拢」，动画结束前不能从文档里摘掉
const closing = ref(false)

let reduced = false
let mq: MediaQueryList | null = null
let ro: ResizeObserver | null = null
let timer = 0
let moving = false // 动画中元素带着位移，量出来的宽度偏大，不能拿来判断放不放得下

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
// v-if 关闭时函数 ref 会收到占位注释节点，只留真正挂着的元素
const live = () => cells.filter((el): el is HTMLElement => el instanceof HTMLElement && el.isConnected)
const reset = (el: HTMLElement) => (el.style.cssText = '')

async function toggle() {
  if (!hasMiddle.value) return
  window.clearTimeout(timer)
  const D = props.expandDuration
  if (reduced) {
    // 减弱动态：内容和功能照常切换，只是不播动画
    return void (expanded.value = !expanded.value, closing.value = false)
  }
  const root = rootEl.value
  const ell = ellEl.value
  if (!root || !ell) return
  const open = !expanded.value
  moving = true
  // 先记下每个元素此刻的视觉位置（可能停在上一段动画中途），清掉内联样式后
  // 布局直接切到目标态，再用 FLIP 从记录位置补回来：连点时从当前位置反向，不跳位不叠加
  const vis = new Map<HTMLElement, { l: number; t: number; w: number; o: string }>()
  for (const n of [ell, colEl.value, ...live()].filter((n): n is HTMLElement => !!n)) {
    vis.set(n, snap(n))
    reset(n)
    for (const s of n.querySelectorAll<HTMLElement>('.fx-bc__sep')) reset(s)
  }
  const e0 = vis.get(ell)!
  expanded.value = open
  closing.value = !open
  await nextTick()
  const after = live()
  // 脱离文档流钉在刚才的视觉位置：收起时隐藏层级和收起按钮要让出布局，
  // 展开时省略号要收缩宽度，这些占位变化都不能连带挤动别的元素
  const nr = root.getBoundingClientRect()
  const pin = (x: HTMLElement) => {
    const v = vis.get(x)!
    Object.assign(x.style, { position: 'absolute', left: \`\${v.l - nr.left}px\`, top: \`\${v.t - nr.top}px\` })
  }
  if (!open) {
    for (const c of after) if (c.dataset.mid) pin(c)
    if (colEl.value) pin(colEl.value)
  } else {
    pin(ell)
    ell.style.paddingInline = '6px'
    ell.style.width = \`\${e0.w}px\`
  }
  const er = ell.getBoundingClientRect()
  const cx = er.left + er.width / 2, cy = er.top + er.height / 2
  const toCenter = (x: HTMLElement) => {
    const r = x.getBoundingClientRect()
    return \`translate(\${cx - r.left - r.width / 2}px, \${cy - r.top - r.height / 2}px) scale(0.94)\`
  }
  // 展开时离省略号近的先出现，收起时反过来（远的先走）
  const mids = after.filter((c) => c.dataset.mid)
  const dist = (x: HTMLElement) => Math.abs(x.getBoundingClientRect().left + x.offsetWidth / 2 - cx)
  mids.sort((a, b) => (open ? 1 : -1) * (dist(a) - dist(b)))
  const delays = new Map<HTMLElement, number>(mids.map((m, i) => [m, i * D * 0.1]))
  for (const c of after) {
    c.style.transition = 'none'
    const v = vis.get(c)
    if (v) {
      const r = c.getBoundingClientRect()
      c.style.transform = \`translate(\${v.l - r.left}px, \${v.t - r.top}px)\`
      c.style.opacity = v.o
    } else {
      // 新出现的层级从省略号中心起步，分隔符横向拉开同步出现
      c.style.opacity = '0'
      c.style.transform = toCenter(c)
      const s = c.querySelector<HTMLElement>('.fx-bc__sep')!
      s.style.transition = 'none'
      s.style.opacity = '0'
      s.style.transform = 'scaleX(0.01)'
    }
  }
  ell.style.transition = 'none'
  ell.style.opacity = open ? e0.o : '0'
  ell.style.transform = open ? 'none' : 'scale(0.85)'
  // 展开：收起按钮此刻刚挂载，补一个从右侧淡入的起点
  const col = colEl.value
  if (open && col) {
    col.style.transition = 'none'
    col.style.opacity = '0'
    col.style.transform = 'translateX(8px)'
  }
  void root.offsetWidth
  for (const c of after) {
    const d = delays.get(c) ?? 0
    c.style.transition = \`transform \${D}ms \${EASE} \${d}ms, opacity \${D}ms \${EASE} \${d}ms\`
    const leaving = !open && c.dataset.mid
    c.style.transform = leaving ? toCenter(c) : ''
    c.style.opacity = leaving ? '0' : ''
    if (open || !vis.has(c))
      for (const s of c.querySelectorAll<HTMLElement>('.fx-bc__sep')) {
        s.style.transition = \`transform \${D}ms \${EASE} \${d}ms, opacity \${D}ms \${EASE} \${d}ms\`
        s.style.transform = ''
        s.style.opacity = ''
      }
  }
  ell.style.transition = \`transform \${D}ms \${EASE}, opacity \${D}ms \${EASE}\${open ? \`, width \${D}ms \${EASE}\` : ''}\`
  if (open) {
    ell.style.opacity = '0'
    ell.style.transform = 'scale(0.85)'
    ell.style.width = '0px'
    if (col) {
      col.style.transition = \`transform \${D}ms \${EASE} \${D * 0.9}ms, opacity \${D}ms \${EASE} \${D * 0.9}ms\`
      col.style.opacity = ''
      col.style.transform = ''
    }
  } else {
    ell.style.opacity = ''
    ell.style.transform = ''
    if (col) {
      col.style.transition = \`opacity \${D * 0.4}ms \${EASE}\`
      col.style.opacity = '0'
    }
  }
  timer = window.setTimeout(() => {
    // 动画结束：首尾项清掉 transform 回到正常布局；隐藏层级随 closing 撤出文档，无需清理
    moving = closing.value = false
    for (const c of live()) if (!c.dataset.mid) reset(c)
    reset(ell)
    if (colEl.value) reset(colEl.value)
    // 展开态超出容器就自动退回折叠态，当前项保持可见
    if (expanded.value && root.scrollWidth > root.clientWidth + 1) expanded.value = false
  }, Math.max(D + (mids.length - 1) * D * 0.1, D * 1.4) + 60)
}

const snap = (el: HTMLElement) => {
  const r = el.getBoundingClientRect()
  return { l: r.left, t: r.top, w: r.width, o: getComputedStyle(el).opacity }
}

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMq)
  // 回调里改布局会再触发一次 observe，挪到下一帧交避免 ResizeObserver 未投递告警
  ro = new ResizeObserver(() => requestAnimationFrame(checkFit))
  if (rootEl.value) ro.observe(rootEl.value)
})
const onMq = (e: MediaQueryListEvent) => (reduced = e.matches)
// 窗口变窄导致展开态放不下时自动回到折叠态
function checkFit() {
  const root = rootEl.value
  if (!moving && expanded.value && root && root.scrollWidth > root.clientWidth + 1) expanded.value = false
}

watch([() => props.items.length, () => props.maxVisible], ([n, m]) => {
  if (n <= m) {
    expanded.value = false
    closing.value = false
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(timer); mq?.removeEventListener('change', onMq); ro?.disconnect()
})
<\/script>

<template>
  <nav ref="rootEl" class="fx-bc" :class="{ 'is-expanded': expanded }" :style="{ '--d': expandDuration + 'ms' }" aria-label="所在位置">
    <template v-for="(label, i) in items" :key="i">
      <span v-if="expanded || closing || !isMiddle(i)" :ref="cellRef(i)" class="fx-bc__cell" :data-mid="isMiddle(i) ? '1' : undefined">
        <span v-if="i > 0" class="fx-bc__sep" aria-hidden="true">/</span>
        <span class="fx-bc__label" :class="{ 'is-current': i === items.length - 1 }">{{ label }}</span>
      </span>
      <!-- 省略号在 v-for 里，用函数 ref：v-for 内的字符串 ref 会被 Vue 收集成数组 -->
      <button v-if="i === 0 && hasMiddle" :ref="(el) => (ellEl = el as HTMLButtonElement)" type="button" class="fx-bc__ellipsis" v-bind="$attrs"
        :disabled="expanded" :aria-expanded="expanded" :aria-label="\`展开其余 \${items.length - maxVisible + 1} 级\`" @click="toggle">
        {{ ellipsisLabel }}
      </button>
    </template>
    <button v-if="expanded || closing" ref="colEl" type="button" class="fx-bc__collapse" :disabled="!expanded" :aria-expanded="expanded" :aria-label="collapseLabel" @click="toggle">
      {{ collapseLabel }}
    </button>
  </nav>
</template>

<style scoped>
.fx-bc { position: relative; display: inline-flex; align-items: center; max-width: 100%; font-size: 14px; line-height: 1.4; }
.fx-bc__cell { display: inline-flex; align-items: center; flex: none; }
.fx-bc__sep {
  margin: 0 4px;
  /* --fx-line 直接当文字太淡看不见，用文字色调淡，读起来仍是分隔符的浅灰 */
  color: color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent);
  transform-origin: left center;
}
.fx-bc__label { color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent); white-space: nowrap; }
.fx-bc__label.is-current { color: var(--fx-ink, #16181d); font-weight: 600; }
.fx-bc__ellipsis {
  display: inline-flex; align-items: center; justify-content: center; overflow: hidden; flex: none;
  padding: 2px 6px; border: 0; background: none; color: var(--fx-ink, #16181d);
  font: inherit; white-space: nowrap; cursor: pointer;
}
.fx-bc__ellipsis:disabled { pointer-events: none; cursor: default; }
.fx-bc.is-expanded .fx-bc__ellipsis {
  /* 动画结束清掉内联样式后，由这条规则保持收缩状态 */
  width: 0; padding: 2px 0; opacity: 0; transform: scale(0.85);
}
.fx-bc__collapse {
  flex: none; margin-left: 8px; padding: 2px 7px;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 6px; background: none;
  color: var(--fx-ink, #16181d); font: inherit; white-space: nowrap; cursor: pointer;
  opacity: 0; transform: translateX(8px); pointer-events: none;
  transition: opacity calc(var(--d, 280ms) * 0.4) cubic-bezier(0.22, 1, 0.36, 1),
    transform calc(var(--d, 280ms) * 0.4) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-bc.is-expanded .fx-bc__collapse {
  opacity: 1; transform: none; pointer-events: auto;
  transition-duration: calc(var(--d, 280ms) * 0.5);
  transition-delay: calc(var(--d, 280ms) * 0.9);
}
.fx-bc__ellipsis:focus-visible, .fx-bc__collapse:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .fx-bc__cell, .fx-bc__sep, .fx-bc__ellipsis, .fx-bc__collapse { transition: none !important; }
}
</style>
`;export{e as default};