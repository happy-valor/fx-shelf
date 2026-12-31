var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

type Dir = 'top' | 'bottom' | 'left' | 'right'

const props = withDefaults(
  defineProps<{
    /** 气泡菜单相对触发按钮的方向；auto 按视口剩余空间自动选 */
    placement?: 'auto' | Dir
    /** 连接线长度，也是面板与按钮之间的间距，单位 px */
    distance?: number
    /** 菜单面板展开和收回的动画时长，单位 ms */
    duration?: number
    /** 菜单项逐条入场的时间间隔，单位 ms；项多时自动压缩 */
    itemStagger?: number
  }>(),
  { placement: 'auto', distance: 12, duration: 220, itemStagger: 45 },
)

const root = ref<HTMLElement>()
const btn = ref<HTMLElement>()
const panel = ref<HTMLElement>()
const list = ref<HTMLElement>()

const open = ref(false)
const dir = ref<Dir>('bottom')
const empty = ref(false)
const reduced = ref(false)
// 菜单项数量只有渲染后才知道，压缩过的间隔放在这里交给 CSS 用
const stagger = ref(props.itemStagger)

let mq: MediaQueryList | null = null

const DIRS: Dir[] = ['bottom', 'top', 'right', 'left']

function itemEls(): HTMLElement[] {
  return list.value ? (Array.from(list.value.children) as HTMLElement[]) : []
}

function usable(els: HTMLElement[]) {
  return els.filter((el) => (el as HTMLButtonElement).disabled !== true)
}

// 序号写进 --i，入场延迟由 CSS 算，省掉每项一个定时器
function collectItems() {
  const els = itemEls()
  empty.value = els.length === 0
  els.forEach((el, i) => el.style.setProperty('--i', String(i)))
  stagger.value = els.length > 1 ? Math.min(props.itemStagger, Math.round(340 / (els.length - 1))) : props.itemStagger
}

function space() {
  const r = btn.value!.getBoundingClientRect()
  return { r, top: r.top, bottom: window.innerHeight - r.bottom, left: r.left, right: window.innerWidth - r.right }
}

function chooseDir() {
  if (props.placement !== 'auto') return props.placement
  const s = space()
  const needV = (panel.value?.offsetHeight ?? 0) + props.distance + 8
  const needH = (panel.value?.offsetWidth ?? 0) + props.distance + 8
  for (const d of DIRS) if (s[d] >= (d === 'bottom' || d === 'top' ? needV : needH)) return d
  // 四个方向都放不下：挑剩余空间最大的方向，面板再靠限高内滚动兜住
  return DIRS.reduce((a, b) => (s[b] > s[a] ? b : a))
}

function clampHeight() {
  if (!panel.value) return
  const s = space()
  const room = dir.value === 'bottom' ? s.bottom : dir.value === 'top' ? s.top : Math.max(s.top, s.bottom)
  panel.value.style.maxHeight = \`\${Math.max(96, room - props.distance - 8)}px\`
}

function onDocDown(e: MouseEvent) {
  if (root.value && !root.value.contains(e.target as Node)) close()
}

function openMenu() {
  if (open.value) return
  collectItems()
  dir.value = chooseDir()
  clampHeight()
  open.value = true
  document.addEventListener('mousedown', onDocDown)
}

function close() {
  if (!open.value) return
  open.value = false
  document.removeEventListener('mousedown', onDocDown)
}

function focusItem(at: number) {
  const els = usable(itemEls())
  if (!els.length) return
  els[(at < 0 ? els.length : at) % els.length]!.focus()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    close()
    btn.value?.focus()
    return
  }
  const fwd = e.key === 'ArrowDown' || e.key === 'ArrowRight'
  const back = e.key === 'ArrowUp' || e.key === 'ArrowLeft'
  if (!fwd && !back) return
  e.preventDefault()
  if (!open.value) {
    openMenu()
    // 面板可见后菜单项才可聚焦
    nextTick(() => focusItem(0))
    return
  }
  const at = usable(itemEls()).indexOf(document.activeElement as HTMLElement)
  focusItem(fwd ? at + 1 : at - 1)
}

function onListClick(e: MouseEvent) {
  const el = (e.target as Element).closest('button, a, input, [role="menuitem"]')
  // 禁用项不响应点击，也不关闭菜单
  if (!el || el.closest('[disabled]') || !list.value?.contains(el)) return
  close()
}

function onMq() {
  reduced.value = mq?.matches ?? false
}

onMounted(() => {
  collectItems()
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  mq.addEventListener('change', onMq)
})

onBeforeUnmount(() => {
  mq?.removeEventListener('change', onMq)
  document.removeEventListener('mousedown', onDocDown)
})

const vars = computed(() => ({
  '--dist': \`\${props.distance}px\`,
  '--push': \`\${Math.round(props.distance * 0.35)}px\`,
  '--dur': \`\${reduced.value ? 0 : props.duration}ms\`,
  '--stagger': \`\${reduced.value ? 0 : stagger.value}ms\`,
}))
<\/script>

<template>
  <span ref="root" class="fx-poo" :class="[\`fx-poo--\${dir}\`, { 'is-open': open }]" :style="vars" @keydown="onKey">
    <button ref="btn" type="button" class="fx-poo__btn" aria-haspopup="menu" :aria-expanded="open" @click="open ? close() : openMenu()">
      <slot />
    </button>
    <span class="fx-poo__line" aria-hidden="true"></span>
    <span class="fx-poo__arrow" aria-hidden="true"></span>
    <div ref="panel" class="fx-poo__panel" :class="{ 'is-empty': empty }">
      <div ref="list" class="fx-poo__list" @click="onListClick">
        <slot name="menu" />
      </div>
    </div>
  </span>
</template>

<style scoped>
.fx-poo { position: relative; display: inline-block; }
.fx-poo__btn { padding: 8px 14px; border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px; background: var(--fx-surface, #fff); color: var(--fx-ink, #16181d); font: inherit; cursor: pointer; transition: background-color 0.15s, border-color 0.15s; }
.fx-poo__btn:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 7%, var(--fx-surface, #fff)); }
.fx-poo__btn:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
/* 打开后按钮保持轻微激活，提示菜单还挂着 */
.fx-poo.is-open .fx-poo__btn { background: color-mix(in srgb, var(--fx-ink, #16181d) 12%, var(--fx-surface, #fff)); border-color: color-mix(in srgb, var(--fx-ink, #16181d) 26%, var(--fx-line, #d9dce1)); }

/* 四个方向只换这六个变量：线的生长轴、面板缩回方向、条目滑入方向、缩放基点 */
.fx-poo--bottom { --lsx: 1; --lsy: 0; --tx: 0; --ty: -1; --ix: 0; --iy: -1; --origin: top center; }
.fx-poo--top { --lsx: 1; --lsy: 0; --tx: 0; --ty: 1; --ix: 0; --iy: 1; --origin: bottom center; }
.fx-poo--right { --lsx: 0; --lsy: 1; --tx: -1; --ty: 0; --ix: -1; --iy: 0; --origin: left center; }
.fx-poo--left { --lsx: 0; --lsy: 1; --tx: 1; --ty: 0; --ix: 1; --iy: 0; --origin: right center; }

.fx-poo__line { position: absolute; background: var(--fx-accent, #e5482d); transform: scale(var(--lsx), var(--lsy)); transition: transform var(--dur) cubic-bezier(0.4, 0, 0.2, 1) 80ms; }
.is-open .fx-poo__line { transform: none; transition: transform var(--dur) cubic-bezier(0.2, 0.8, 0.2, 1); }
.fx-poo--bottom .fx-poo__line { left: 50%; top: 100%; width: 2px; height: var(--dist); margin-left: -1px; transform-origin: top center; }
.fx-poo--top .fx-poo__line { left: 50%; bottom: 100%; width: 2px; height: var(--dist); margin-left: -1px; transform-origin: bottom center; }
.fx-poo--right .fx-poo__line { top: 50%; left: 100%; width: var(--dist); height: 2px; margin-top: -1px; transform-origin: left center; }
.fx-poo--left .fx-poo__line { top: 50%; right: 100%; width: var(--dist); height: 2px; margin-top: -1px; transform-origin: right center; }

.fx-poo__arrow { position: absolute; width: 0; height: 0; border: 4px solid transparent; opacity: 0; transition: opacity 100ms cubic-bezier(0.4, 0, 0.2, 1) 80ms; }
.is-open .fx-poo__arrow { opacity: 1; transition: opacity 140ms cubic-bezier(0.2, 0.8, 0.2, 1) calc(var(--dur) * 0.6); }
.fx-poo--bottom .fx-poo__arrow { left: 50%; top: calc(100% + var(--dist) - 4px); margin-left: -4px; border-top-color: var(--fx-accent, #e5482d); }
.fx-poo--top .fx-poo__arrow { left: 50%; bottom: calc(100% + var(--dist) - 4px); margin-left: -4px; border-bottom-color: var(--fx-accent, #e5482d); }
.fx-poo--right .fx-poo__arrow { top: 50%; left: calc(100% + var(--dist) - 4px); margin-top: -4px; border-left-color: var(--fx-accent, #e5482d); }
.fx-poo--left .fx-poo__arrow { top: 50%; right: calc(100% + var(--dist) - 4px); margin-top: -4px; border-right-color: var(--fx-accent, #e5482d); }

.fx-poo__panel { position: absolute; box-sizing: content-box; width: max-content; min-width: 116px; max-width: 240px; padding: 6px; border: 1px solid var(--fx-line, #d9dce1); border-radius: 10px; background: var(--fx-surface, #fff); box-shadow: 0 10px 26px color-mix(in srgb, var(--fx-ink, #16181d) 18%, transparent); overflow: auto; visibility: hidden; transition: visibility 0s calc(var(--dur) + 80ms); }
.is-open .fx-poo__panel { visibility: visible; transition: visibility 0s; }
/* 没有菜单项时只显示连接线，面板整个不参与显示 */
.fx-poo__panel.is-empty { display: none; }
.fx-poo--bottom .fx-poo__panel { top: calc(100% + var(--dist)); left: 50%; transform: translateX(-50%); }
.fx-poo--top .fx-poo__panel { bottom: calc(100% + var(--dist)); left: 50%; transform: translateX(-50%); }
.fx-poo--right .fx-poo__panel { left: calc(100% + var(--dist)); top: 50%; transform: translateY(-50%); }
.fx-poo--left .fx-poo__panel { right: calc(100% + var(--dist)); top: 50%; transform: translateY(-50%); }

/* 面板以连接线末端为原点，关闭时先让条目淡掉约 80ms 再沿原路缩回按钮 */
.fx-poo__list { transform: translate(calc(var(--tx) * var(--push)), calc(var(--ty) * var(--push))) scale(0.86); opacity: 0; transform-origin: var(--origin); transition: transform var(--dur) cubic-bezier(0.4, 0, 0.2, 1) 80ms, opacity 80ms linear; }
.is-open .fx-poo__list { transform: none; opacity: 1; transition: transform var(--dur) cubic-bezier(0.2, 0.8, 0.2, 1), opacity var(--dur) cubic-bezier(0.2, 0.8, 0.2, 1); }
.fx-poo__list :slotted(*) { transform: translate(calc(var(--ix) * 10px), calc(var(--iy) * 10px)); opacity: 0; transition: transform 80ms linear, opacity 80ms linear; }
.is-open .fx-poo__list :slotted(*) { transform: none; opacity: 1; transition: transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1) calc(60ms + var(--i, 0) * var(--stagger)), opacity 160ms cubic-bezier(0.2, 0.8, 0.2, 1) calc(60ms + var(--i, 0) * var(--stagger)); }

@media (prefers-reduced-motion: reduce) {
  .fx-poo__btn, .fx-poo__line, .fx-poo__arrow, .fx-poo__panel, .fx-poo__list, .fx-poo__list :slotted(*) { transition-duration: 0s !important; transition-delay: 0s !important; }
}
</style>
`;export{e as default};