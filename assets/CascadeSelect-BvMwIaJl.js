var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface CascadeOption {
  label: string
  value: string
  children?: CascadeOption[]
}

const props = withDefaults(
  defineProps<{
    /** 级联选项数据，每项含 label、value、children */
    options?: CascadeOption[]
    /** 当前已选完整路径 */
    modelValue?: string
    /** 输入框中完整路径的分隔符 */
    separator?: string
    /** 未选择时输入框里的占位提示 */
    placeholder?: string
    /** 列展开、切换和收起的基础时长，单位 ms */
    duration?: number
    /** 每列宽度，单位 px，窄屏时按可用空间压缩到最小 120px */
    columnWidth?: number
  }>(),
  { options: () => [], modelValue: '', separator: ' / ', placeholder: '请选择', duration: 220, columnWidth: 160 },
)

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

// JS 里定位选中竖条、算面板高度要用行高/列内边距，CSS 走 --row，两处要一起改
const ROW = 34
const PAD = 6
// 规格给的 180/160/140ms 按默认 duration=220 折算成比例，让 duration 真的全局起作用
const R_CLOSE = 0.82
const R_OUT = 0.73
const R_FILL = 0.64

const root = ref<HTMLDivElement>()
const open = ref(false)
const closing = ref(false)
// active[i] = 第 i 列选中的下标；展开的列数 = active.length + 1
const active = ref<number[]>([])
const display = ref(props.modelValue)
const avail = ref(0)
let noMotion = false
let observer: ResizeObserver | null = null
let timer = 0

const columns = computed(() => {
  const cols: { key: string; items: CascadeOption[] }[] = []
  let items = props.options
  let key = 'c'
  for (let i = 0; i <= active.value.length; i++) {
    cols.push({ key, items })
    const sel = active.value[i]
    const node = sel == null ? undefined : items[sel]
    if (!node?.children?.length) break
    items = node.children
    key = \`\${key}/\${sel}:\${node.value}\`
  }
  return cols
})

const effW = computed(() => {
  const n = columns.value.length
  if (!avail.value || !n) return props.columnWidth
  return Math.max(120, Math.min(props.columnWidth, Math.floor(avail.value / n)))
})

const bodyH = computed(
  () => Math.min(Math.max(...columns.value.map((c) => c.items.length), 0) * ROW + PAD * 2, 240),
)

const vars = computed(() => ({
  '--row': \`\${ROW}px\`,
  '--colw': \`\${effW.value}px\`,
  '--d': \`\${props.duration}ms\`,
  '--d-close': \`\${Math.round(props.duration * R_CLOSE)}ms\`,
  '--d-out': \`\${Math.round(props.duration * R_OUT)}ms\`,
  '--d-fill': \`\${Math.round(props.duration * R_FILL)}ms\`,
}))

function pathToText(path: number[]) {
  const labels: string[] = []
  let items = props.options
  for (const i of path) {
    labels.push(items[i].label)
    items = items[i].children ?? []
  }
  return labels.join(props.separator)
}

// 按已选路径反查下标链，重新打开时据此自动展开到对应层级
function findPath(text: string) {
  const out: number[] = []
  let items = props.options
  for (const label of text ? text.split(props.separator) : []) {
    const i = items.findIndex((o) => o.label === label)
    if (i < 0) return []
    out.push(i)
    if (!items[i].children?.length) break
    items = items[i].children
  }
  return out
}

function onDocPointer(e: PointerEvent) {
  if (root.value && !root.value.contains(e.target as Node)) startClose()
}
function onDocKey(e: KeyboardEvent) {
  if (e.key === 'Escape') startClose()
}
function detach() {
  document.removeEventListener('pointerdown', onDocPointer)
  document.removeEventListener('keydown', onDocKey)
}

function openPanel() {
  if (!props.options.length || open.value) return
  active.value = findPath(display.value)
  open.value = true
  document.addEventListener('pointerdown', onDocPointer)
  document.addEventListener('keydown', onDocKey)
}

function startClose(commit?: string) {
  if (!open.value || closing.value) return
  closing.value = true
  window.clearTimeout(timer)
  // 减弱动态时不等动画结束，直接落终态
  timer = window.setTimeout(
    () => {
      open.value = false
      closing.value = false
      active.value = []
      detach()
      if (commit && commit !== display.value) {
        display.value = commit
        emit('update:modelValue', commit)
      }
    },
    noMotion ? 0 : Math.round(props.duration * R_CLOSE),
  )
}
function select(colIndex: number, idx: number) {
  if (closing.value) return
  const node = columns.value[colIndex]?.items[idx]
  if (!node) return
  const path = [...active.value.slice(0, colIndex), idx]
  if (node.children?.length) active.value = path
  else startClose(pathToText(path))
}

watch(
  () => props.modelValue,
  (v) => (display.value = v),
)

onMounted(() => {
  noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  observer = new ResizeObserver((entries) => (avail.value = entries[0]?.contentRect.width ?? 0))
  if (root.value) observer.observe(root.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  window.clearTimeout(timer)
  detach()
})
<\/script>

<template>
  <div ref="root" class="fx-casc" :class="{ 'is-open': open }" :style="vars">
    <button type="button" class="fx-casc__trigger" :disabled="!options.length" :aria-expanded="open ? 'true' : 'false'" @click="open && !closing ? startClose() : openPanel()">
      <span class="fx-casc__value">
        <Transition name="fx-casc-fill"><span :key="display" class="fx-casc__text" :class="{ 'is-ph': !display }">{{ display || placeholder }}</span></Transition>
      </span>
      <span class="fx-casc__arrow" aria-hidden="true"></span>
    </button>
    <!-- 面板只是裁剪盒（高度动画）；描边放在 cols 上，收起时不会残留一条边框线 -->
    <div class="fx-casc__panel" :class="{ 'is-out': closing }" :style="{ height: open && !closing ? bodyH + 'px' : '0px' }">
      <div v-if="open" class="fx-casc__cols" :class="{ 'is-out': closing }">
        <TransitionGroup tag="div" name="fx-casc-col" class="fx-casc__track">
          <div v-for="(col, i) in columns" :key="col.key" class="fx-casc__col" :class="{ 'is-first': i === 0 }">
            <span class="fx-casc__bar" :class="{ 'is-on': active[i] != null }" :style="{ transform: \`translateY(\${(active[i] ?? 0) * ROW}px)\` }" aria-hidden="true"><i /></span>
            <button v-for="(item, j) in col.items" :key="item.value" type="button" class="fx-casc__row" :class="{ 'is-sel': active[i] === j }" @click="select(i, j)">{{ item.label }}</button>
          </div>
        </TransitionGroup>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-casc { position: relative; font-size: 14px; color: var(--fx-ink, #16181d); }
.fx-casc__trigger {
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 42px; padding: 8px 12px;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px; background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d); font: inherit; text-align: left; cursor: pointer;
}
.fx-casc__trigger:hover { border-color: color-mix(in srgb, var(--fx-ink, #16181d) 35%, var(--fx-line, #d9dce1)); }
.fx-casc.is-open .fx-casc__trigger { border-color: var(--fx-accent, #e5482d); }
.fx-casc__trigger:focus-visible {
  border-color: var(--fx-accent, #e5482d); outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px;
}
.fx-casc__trigger:disabled { opacity: 0.5; cursor: not-allowed; }
.fx-casc__value { position: relative; flex: 1; min-width: 0; height: 20px; }
.fx-casc__text { display: block; max-width: 100%; line-height: 20px; white-space: nowrap; overflow-x: auto; }
.fx-casc__text.is-ph { color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, var(--fx-surface, #fff)); }
.fx-casc__arrow {
  flex: none; width: 8px; height: 8px; margin-top: -3px;
  border-right: 2px solid color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
  border-bottom: 2px solid color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
  transform: rotate(45deg); transition: transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-casc.is-open .fx-casc__arrow { transform: rotate(225deg); }
.fx-casc__panel {
  position: absolute; z-index: 5; top: calc(100% + 6px); left: 0; right: 0; height: 0; overflow: hidden;
  transition: height var(--d) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-casc__panel.is-out { transition-duration: var(--d-close); transition-timing-function: cubic-bezier(0.4, 0, 1, 1); }
.fx-casc__cols {
  position: absolute; inset: 0; background: var(--fx-surface, #fff); border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px; box-shadow: 0 10px 24px rgb(0 0 0 / 0.12);
  transition: transform var(--d-close) cubic-bezier(0.4, 0, 1, 1), opacity var(--d-close) cubic-bezier(0.4, 0, 1, 1);
}
.fx-casc__cols.is-out { transform: translateX(-16px); opacity: 0; }
.fx-casc__track { display: flex; align-items: stretch; height: 100%; overflow-x: auto; }
.fx-casc__col { position: relative; flex: none; width: var(--colw); overflow-x: hidden; overflow-y: auto; }
.fx-casc__col + .fx-casc__col { border-left: 1px solid var(--fx-line, #d9dce1); }
/* 竖条用 translateY 滑到目标行，切换选中时旧行到新行连续移动，不重画出 */
.fx-casc__bar { position: absolute; top: 6px; left: 0; transition: transform var(--d-out) ease-out; }
.fx-casc__bar i { display: block; width: 3px; height: var(--row); background: var(--fx-accent, #e5482d); transform: scaleY(0); }
.fx-casc__bar.is-on i { transform: scaleY(1); animation: fx-casc-bar-in var(--d-out) ease-out; }
@keyframes fx-casc-bar-in { from { transform: scaleY(0); } }
.fx-casc__row {
  display: block; width: 100%; height: var(--row); padding: 0 10px 0 14px; border: 0; background: transparent;
  color: inherit; font: inherit; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;
}
.fx-casc__row:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff)); }
.fx-casc__row.is-sel { color: var(--fx-accent, #e5482d); background: color-mix(in srgb, var(--fx-accent, #e5482d) 8%, var(--fx-surface, #fff)); }
.fx-casc__row:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: -2px; }
.fx-casc-col-enter-active, .fx-casc-col-leave-active {
  transition:
    width var(--d) cubic-bezier(0.2, 0.8, 0.2, 1),
    transform var(--d) cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity var(--d) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-casc-col-enter-from, .fx-casc-col-leave-to { width: 0 !important; transform: translateX(-12px); opacity: 0; }
.fx-casc__col.is-first.fx-casc-col-enter-from { transform: translateY(8px); }
.fx-casc-col-leave-active { transition-duration: var(--d-out); }
.fx-casc-fill-enter-active, .fx-casc-fill-leave-active {
  transition: transform var(--d-fill) ease-out, opacity var(--d-fill) ease-out;
}
.fx-casc-fill-enter-from { transform: translateX(8px); opacity: 0; }
.fx-casc-fill-leave-to { transform: translateX(-8px); opacity: 0; }
.fx-casc-fill-leave-active { position: absolute; left: 0; right: 0; }
@media (prefers-reduced-motion: reduce) { .fx-casc * { transition: none !important; animation: none !important; } }
</style>
`;export{e as default};