var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 列表行文字内容，按数组顺序显示 */
    items?: string[]
    /** 列表行收起和恢复的动画时长，单位毫秒 */
    duration?: number
    /** 撤销条可点击的倒计时时长，单位毫秒 */
    undoWindow?: number
    /** 撤销按钮显示的文字 */
    actionLabel?: string
  }>(),
  { items: () => ['整理季度报表', '核对发票明细', '回复供应商邮件'], duration: 260, undoWindow: 5000, actionLabel: '撤销' },
)

const STEP = 56 // 行高 48 + 间距 8
type Row = { id: number; text: string; dead: boolean; frozenY: number }
type Bar = { id: number; state: 'in' | 'out-left' | 'out-right'; secs: number; ring: Record<string, string> }

let seq = 0
const rows = ref<Row[]>([])
const bars = ref<Bar[]>([])
const nudgeId = ref(0)
const reduced = ref(false)
const ringEls = new Map<number, SVGCircleElement>()
function bindRing(id: number, el: unknown) {
  if (el instanceof SVGCircleElement) ringEls.set(id, el)
}

// 只保留最近一次删除的撤销条：再次删除时，上一条立即确认。
// bar 在行收完后才出现，但删除瞬间就登记，中途再删也能正确确认上一行
let pending: { row: Row; bar: Bar | null } | null = null
let tick = 0
let showAt: ReturnType<typeof setTimeout> | undefined
let expireAt: ReturnType<typeof setTimeout> | undefined
const timers = new Set<ReturnType<typeof setTimeout>>()
function after(ms: number, fn: () => void) {
  const t = setTimeout(() => {
    timers.delete(t)
    fn()
  }, ms)
  timers.add(t)
  return t
}
function stopClock() {
  clearInterval(tick)
  for (const t of [showAt, expireAt]) {
    if (t) timers.delete(t)
    clearTimeout(t)
  }
  showAt = expireAt = undefined
}

function rebuild(list: string[]) {
  rows.value = list.map((text) => ({ id: ++seq, text, dead: false, frozenY: 0 }))
  bars.value = []
  pending = null
  stopClock()
}
rebuild(props.items)
watch(() => props.items, rebuild)

const listH = computed(() => Math.max(0, rows.value.filter((r) => !r.dead).length * STEP - 8))

function rowY(r: Row) {
  if (r.dead) return r.frozenY // 被删行留在原位收高度，下面的行从它身上滑过——让位动画全靠 translateY 换序号，不用测 DOM
  let n = 0
  for (const x of rows.value) {
    if (x === r) break
    if (!x.dead) n++
  }
  return n * STEP
}

function del(i: number) {
  const r = rows.value[i]!
  if (r.dead) return
  nudgeId.value = r.id // 按钮先下移 2px 再回位，表示点击已被接住
  after(reduced.value ? 0 : 120, () => {
    if (nudgeId.value === r.id) nudgeId.value = 0
    settle() // 旧的未确认删除就此确认
    r.frozenY = rowY(r)
    r.dead = true // 高度收 0、文字淡出上移，其他行同时补位
    pending = { row: r, bar: null }
    showAt = after(reduced.value ? 0 : props.duration, () => {
      bars.value.push({ id: ++seq, state: 'in', secs: Math.max(1, Math.ceil(props.undoWindow / 1000)), ring: {} })
      const bar = bars.value[bars.value.length - 1]! // 要用数组里取出的响应式对象：倒计时才会刷新，撤销时也才认得出是同一条
      pending!.bar = bar
      tick = setInterval(() => (bar.secs = Math.max(0, bar.secs - 1)), 1000)
      expireAt = after(props.undoWindow, settle) // 窗口用完仍未撤销，删除生效
    })
  })
}

function undo(bar: Bar) {
  if (!pending || pending.bar !== bar) return
  stopClock()
  const el = ringEls.get(bar.id)
  if (el && !reduced.value) {
    // 先把动画跑到的当前值冻成内联样式再过渡回满环；只摘动画会瞬间跳满
    bar.ring = { animation: 'none', strokeDashoffset: getComputedStyle(el).strokeDashoffset }
    requestAnimationFrame(() => {
      bar.ring = { animation: 'none', strokeDashoffset: '0px', transition: 'stroke-dashoffset 180ms ease-out' }
    })
  }
  leave(bar, 'out-left')
  pending.row.dead = false // 同一组过渡反向播：高度弹回、文字淡入，下面的行让位回去
  pending = null
}

function settle() {
  if (!pending) return
  const { row, bar } = pending
  stopClock()
  if (bar) leave(bar, 'out-right')
  rows.value = rows.value.filter((x) => x.id !== row.id) // 确认删除，下面的行补位
  pending = null
}

function leave(bar: Bar, dir: 'out-left' | 'out-right') {
  if (bar.state !== 'in') return
  bar.state = dir
  after(260, () => (bars.value = bars.value.filter((b) => b.id !== bar.id)))
}

let motionQuery: MediaQueryList | undefined
function onMotion(e: MediaQueryListEvent) {
  reduced.value = e.matches
}
onMounted(() => {
  motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotion)
})
onBeforeUnmount(() => {
  stopClock()
  for (const t of timers) clearTimeout(t)
  timers.clear()
  motionQuery?.removeEventListener('change', onMotion)
})
<\/script>

<template>
  <div class="fx-usb" :style="{ '--fx-usb-dur': \`\${duration}ms\`, '--fx-usb-win': \`\${undoWindow}ms\` }">
    <div class="fx-usb__list" :style="{ height: \`\${listH}px\` }">
      <div v-for="(r, i) in rows" :key="r.id" class="fx-usb__row" :class="{ 'is-dead': r.dead }" :style="{ transform: \`translateY(\${rowY(r)}px)\` }">
        <div class="fx-usb__inner">
          <span class="fx-usb__text">{{ r.text }}</span>
          <button type="button" class="fx-usb__del" data-fx-target :class="{ 'is-nudge': nudgeId === r.id }"
            :disabled="r.dead" :aria-label="\`删除\${r.text}\`" @click="del(i)">删除</button>
        </div>
      </div>
    </div>
    <div v-for="b in bars" :key="b.id" class="fx-usb__bar" :class="\`is-\${b.state}\`" role="status">
      <span class="fx-usb__msg">已删除 1 项</span>
      <span class="fx-usb__timer">
        <svg v-if="!reduced" class="fx-usb__dial" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
          <circle class="fx-usb__track" cx="14" cy="14" r="12" />
          <circle class="fx-usb__prog" cx="14" cy="14" r="12" :style="b.ring" :ref="(el) => bindRing(b.id, el)" />
        </svg>
        <span class="fx-usb__secs">{{ b.secs }}</span>
      </span>
      <button type="button" class="fx-usb__undo" @click="undo(b)">{{ actionLabel }}</button>
    </div>
  </div>
</template>

<style scoped>
.fx-usb {
  --fx-usb-ease: cubic-bezier(0.2, 0, 0, 1);
  position: relative; width: 100%; max-width: 100%;
  padding-bottom: 64px; /* 给撤销条留位，独立使用时也不压住最后一行 */
}
.fx-usb__list { position: relative; }
.fx-usb__row {
  position: absolute; top: 0; left: 0; box-sizing: border-box; width: 100%; height: 48px; overflow: hidden;
  transition: height var(--fx-usb-dur) var(--fx-usb-ease), transform var(--fx-usb-dur) var(--fx-usb-ease);
}
.fx-usb__row.is-dead { height: 0; }
.fx-usb__inner {
  display: flex; align-items: center; gap: 12px; height: 48px;
  border-bottom: 1px solid var(--fx-line, #d9dce1); /* 描边在内层，随行收高度被裁掉、随文字淡出 */
  transition: opacity var(--fx-usb-dur) var(--fx-usb-ease), transform var(--fx-usb-dur) var(--fx-usb-ease);
}
.fx-usb__row.is-dead .fx-usb__inner { opacity: 0; transform: translateY(-8px); }
.fx-usb__text {
  flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  color: var(--fx-ink, #16181d);
}
.fx-usb__del {
  flex: none; padding: 6px 10px; border: 0; border-radius: 8px; background: transparent; font: inherit; font-size: 14px; cursor: pointer;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  transition: color 0.15s ease, background-color 0.15s ease;
}
.fx-usb__del:hover:not(:disabled) { color: var(--fx-accent, #e5482d); background: color-mix(in srgb, var(--fx-ink, #16181d) 7%, transparent); }
.fx-usb__del:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-usb__del.is-nudge { animation: fx-usb-nudge 120ms ease-out; }
@keyframes fx-usb-nudge { 50% { transform: translateY(2px); } }
.fx-usb__bar {
  position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; width: min(340px, 100%); margin: 0 auto;
  display: flex; align-items: center; gap: 10px; padding: 10px 12px 10px 16px;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 12px; color: var(--fx-ink, #16181d);
  background: color-mix(in srgb, var(--fx-surface, #fff) 91%, var(--fx-ink, #16181d));
  box-shadow: 0 12px 28px rgb(0 0 0 / 0.16);
}
.fx-usb__bar.is-in { animation: fx-usb-bar-in 240ms cubic-bezier(0.16, 1, 0.3, 1) backwards; }
.fx-usb__bar.is-out-left { --fx-usb-out: translateX(-24px); }
.fx-usb__bar.is-out-right { --fx-usb-out: translateX(24px); }
.fx-usb__bar.is-out-left, .fx-usb__bar.is-out-right { animation: fx-usb-bar-out 240ms var(--fx-usb-ease) forwards; }
@keyframes fx-usb-bar-in { from { transform: translateY(24px) scale(0.98); opacity: 0; } }
@keyframes fx-usb-bar-out { to { transform: var(--fx-usb-out); opacity: 0; } }
.fx-usb__msg { flex: 1; min-width: 0; font-size: 14px; font-weight: 600; }
.fx-usb__timer { position: relative; flex: none; display: grid; place-items: center; width: 28px; height: 28px; }
.fx-usb__dial { position: absolute; inset: 0; }
.fx-usb__track { fill: none; stroke: var(--fx-line, #d9dce1); stroke-width: 2; }
.fx-usb__prog {
  fill: none; stroke: var(--fx-accent, #e5482d); stroke-width: 2; stroke-dasharray: 75.4; /* 半径 12 一圈的周长 */
  transform: rotate(-90deg); transform-origin: 14px 14px;
  animation: fx-usb-ring var(--fx-usb-win) linear forwards;
}
@keyframes fx-usb-ring { to { stroke-dashoffset: 75.4; } }
.fx-usb__secs { position: relative; font-size: 11px; font-variant-numeric: tabular-nums; color: var(--fx-ink, #16181d); }
.fx-usb__undo {
  flex: none; padding: 6px 14px; border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px; cursor: pointer;
  background: var(--fx-surface, #fff); color: var(--fx-ink, #16181d); font: inherit; font-size: 14px; font-weight: 600;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.fx-usb__undo:hover { color: var(--fx-accent, #e5482d); border-color: var(--fx-accent, #e5482d); }
.fx-usb__undo:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .fx-usb__row, .fx-usb__inner { transition: none; }
  .fx-usb__row.is-dead .fx-usb__inner { transform: none; }
  .fx-usb__del.is-nudge { animation: none; }
  /* 撤销条只留淡入淡出，左右滑出的方向不再有意义 */
  .fx-usb__bar.is-in, .fx-usb__bar.is-out-left, .fx-usb__bar.is-out-right { animation-name: fx-usb-fade; }
}
@keyframes fx-usb-fade { from { opacity: 0; } }
</style>
`;export{e as default};