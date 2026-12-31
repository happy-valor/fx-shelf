var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs } from 'vue'

interface CommandItem { id: string; label: string; keywords?: string }

const props = withDefaults(
  defineProps<{
    /** 命令列表数据，label 是显示文字，keywords 用于额外匹配 */
    items?: CommandItem[]
    /** 输入框占位文字 */
    placeholder?: string
    /** 面板打开和关闭动画时长，单位毫秒 */
    openDuration?: number
    /** 高亮块在选项间滑动时长，单位毫秒 */
    highlightDuration?: number
    /** 面板内最多完整显示的选项数量，超出后列表滚动 */
    maxVisible?: number
  }>(),
  { items: () => [], placeholder: '输入命令', openDuration: 220, highlightDuration: 240, maxVisible: 6 },
)

// data-* 要落到入口按钮（可点、可 Tab 到的元素），class/style 留在根节点撑尺寸，所以手动挑
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const entryAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([k]) => k !== 'class' && k !== 'style')),
)

// 行高写死：可见项按序号 *ROW 定位，补位时只换序号，全程不用测 DOM
const ROW = 36

const input = ref<HTMLInputElement>()
const entry = ref<HTMLButtonElement>()
const open = ref(false) // 开合状态，驱动 CSS 过渡
const mounted = ref(false) // 关闭动画播完才摘掉浮层
const query = ref('')
const activeId = ref('')
const frozen = ref(new Map<string, number>()) // 上次过滤时的行序，退场项钉在原位收缩
let closeTimer = 0
let openRaf = 0

const cap = computed(() => Math.max(1, Math.round(props.maxVisible)))

function matches(it: CommandItem) {
  const q = query.value.trim().toLowerCase()
  return !q || it.label.toLowerCase().includes(q) || (it.keywords ?? '').toLowerCase().includes(q)
}
const visIdx = computed(() => {
  const m = new Map<string, number>()
  for (const it of props.items) if (matches(it)) m.set(it.id, m.size)
  return m
})
const hlIdx = computed(() => visIdx.value.get(activeId.value) ?? -1)

const panelStyle = computed<Record<string, string>>(() => ({
  '--fx-cp-open': \`\${props.openDuration}ms\`,
  '--fx-cp-hl': \`\${props.highlightDuration}ms\`,
  '--fx-cp-max': \`\${cap.value * ROW + 12}px\`,
}))

function show() {
  window.clearTimeout(closeTimer)
  query.value = ''
  activeId.value = props.items[0]?.id ?? ''
  frozen.value = new Map()
  mounted.value = true
  // 先以关闭态画一帧，下一帧切打开态，过渡才会播出来
  openRaf = requestAnimationFrame(() => {
    openRaf = 0
    open.value = true
    input.value?.focus()
  })
}

function close() {
  if (!open.value) return
  open.value = false
  // 高亮块先淡出 120ms，面板和遮罩在样式里隔着这个延时再退场
  closeTimer = window.setTimeout(() => (mounted.value = false), 120 + props.openDuration + 40)
  entry.value?.focus()
}

function toggle() {
  if (open.value) close()
  else show()
}

function onQuery(e: Event) {
  const oldIdx = visIdx.value // 改 query 前先读，拿到的还是旧的可见行序
  frozen.value = new Map(oldIdx)
  query.value = (e.target as HTMLInputElement).value
  if (hlIdx.value >= 0) return
  // 当前高亮项被过滤掉：高亮块滑到新行序里离原位最近的那个
  let best = ''
  let bestGap = Infinity
  for (const [id, i] of visIdx.value) {
    const gap = Math.abs(i - (oldIdx.get(activeId.value) ?? Infinity))
    if (gap < bestGap) (bestGap = gap), (best = id)
  }
  activeId.value = best
}

// 可见项按新行序挪位；退场项钉在旧行序原位，靠 scaleY(0) 收缩
function posOf(id: string) {
  return visIdx.value.get(id) ?? frozen.value.get(id) ?? 0
}

onBeforeUnmount(() => {
  window.clearTimeout(closeTimer)
  if (openRaf) cancelAnimationFrame(openRaf)
})
<\/script>

<template>
  <div class="fx-cp" :class="{ 'fx-cp--open': open }" @keydown.esc="close">
    <div v-show="mounted" class="fx-cp__overlay" @click="close"></div>
    <div class="fx-cp__anchor">
      <button
        ref="entry"
        v-bind="entryAttrs"
        type="button"
        class="fx-cp__entry"
        :aria-expanded="open"
        aria-haspopup="dialog"
        @click="toggle"
      >
        <span class="fx-cp__icon" aria-hidden="true"></span>
        搜索
      </button>
      <div v-show="mounted" class="fx-cp__panel" :style="panelStyle" aria-label="命令面板">
        <input
          ref="input"
          class="fx-cp__input"
          type="text"
          :placeholder="placeholder"
          :value="query"
          @input="onQuery"
        />
        <div
          class="fx-cp__list"
          :style="{
            height: \`\${Math.min(Math.max(visIdx.size, 1), cap) * ROW + 12}px\`,
            overflow: visIdx.size > cap ? 'auto' : 'hidden',
          }"
        >
          <div
            class="fx-cp__hl"
            :class="{ 'fx-cp__hl--off': hlIdx < 0 }"
            :style="{
              transform: \`translateY(\${Math.max(0, hlIdx) * ROW}px)\`,
              height: hlIdx < 0 ? '0px' : \`\${ROW}px\`,
            }"
            aria-hidden="true"
          ></div>
          <button
            v-for="it in items"
            :key="it.id"
            class="fx-cp__item"
            :class="{ 'fx-cp__item--gone': !visIdx.has(it.id) }"
            :tabindex="visIdx.has(it.id) ? 0 : -1"
            :style="{
              transform: \`translateY(\${posOf(it.id) * ROW}px)\${visIdx.has(it.id) ? '' : ' scaleY(0)'}\`,
            }"
            @click="activeId = it.id"
          >
            {{ it.label }}
          </button>
          <div v-if="!visIdx.size" class="fx-cp__empty">无结果</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-cp { position: relative; display: flex; align-items: flex-start; width: 100%; height: 100%; }
.fx-cp__anchor { position: relative; margin-left: auto; }
.fx-cp__entry {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 13px 26px; border: 1px solid var(--fx-line, #d9dce1); border-radius: 10px;
  background: var(--fx-surface, #fff); color: var(--fx-ink, #16181d);
  font: inherit; font-size: 16px; cursor: pointer;
  transition: border-color 0.16s ease-out;
}
.fx-cp__entry:hover { border-color: color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-line, #d9dce1)); }
.fx-cp__entry:active { border-color: var(--fx-accent, #e5482d); }
.fx-cp__entry:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-cp__icon { position: relative; width: 15px; height: 15px; border: 1.5px solid currentColor; border-radius: 50%; }
.fx-cp__icon::after {
  content: ''; position: absolute; right: -5px; bottom: -4px;
  width: 7px; height: 1.5px; background: currentColor; transform: rotate(45deg);
}
.fx-cp__overlay {
  position: absolute; inset: 0; z-index: 1; opacity: 0;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 28%, transparent);
  transition: opacity 0.18s ease-in;
}
.fx-cp--open .fx-cp__overlay { opacity: 1; transition: opacity 0.18s ease-out; }
.fx-cp__panel {
  position: absolute; top: calc(100% + 8px); right: 0; z-index: 2;
  width: min(300px, 92vw); border: 1px solid var(--fx-line, #d9dce1); border-radius: 12px;
  background: var(--fx-surface, #fff); box-shadow: 0 14px 34px rgb(0 0 0 / 0.16);
  opacity: 0; transform: translateY(8px) scale(0.98); transform-origin: top right;
  pointer-events: none;
  /* 关闭：等高亮块先淡出 120ms 再退场 */
  transition: opacity var(--fx-cp-open, 220ms) ease-in 0.12s,
    transform var(--fx-cp-open, 220ms) ease-in 0.12s;
}
.fx-cp--open .fx-cp__panel {
  opacity: 1; transform: none; pointer-events: auto;
  transition: opacity var(--fx-cp-open, 220ms) cubic-bezier(0.2, 0.8, 0.2, 1),
    transform var(--fx-cp-open, 220ms) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-cp__input {
  display: block; box-sizing: border-box; width: 100%; padding: 12px 14px;
  border: 0; border-bottom: 1px solid var(--fx-line, #d9dce1);
  background: transparent; color: var(--fx-ink, #16181d); font: inherit; font-size: 15px;
}
.fx-cp__input::placeholder { color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent); }
.fx-cp__input:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: -2px; }
.fx-cp__list {
  position: relative; box-sizing: border-box; max-height: var(--fx-cp-max, 216px);
  transition: height 0.2s ease-out;
}
.fx-cp__hl {
  position: absolute; top: 6px; left: 6px; right: 6px; z-index: 0; height: 36px; opacity: 0;
  border: 1px solid color-mix(in srgb, var(--fx-accent, #e5482d) 45%, transparent);
  border-radius: 8px; background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, transparent);
  transition: transform var(--fx-cp-hl, 240ms) cubic-bezier(0.32, 0.72, 0, 1),
    height var(--fx-cp-hl, 240ms) cubic-bezier(0.32, 0.72, 0, 1), opacity 0.12s ease-in;
}
.fx-cp--open .fx-cp__hl { opacity: 1; }
.fx-cp--open .fx-cp__hl--off { opacity: 0; }
.fx-cp__item {
  position: absolute; top: 6px; left: 6px; right: 6px; z-index: 1;
  display: flex; align-items: center; height: 36px; padding: 0 12px;
  border: 0; border-radius: 8px; background: transparent; color: var(--fx-ink, #16181d);
  font: inherit; font-size: 15px; text-align: left; cursor: pointer;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  transform-origin: center top;
  transition: transform 0.2s ease-out, opacity 0.2s ease-out, background-color 0.16s ease-out;
}
.fx-cp__item:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, transparent); }
.fx-cp__item:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: -2px; }
.fx-cp__item--gone {
  z-index: 0; opacity: 0; pointer-events: none;
  transition: transform 0.18s ease-in, opacity 0.18s ease-in;
}
.fx-cp__empty {
  position: absolute; top: 6px; left: 6px; padding: 8px 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent); font-size: 14px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-cp__panel, .fx-cp__overlay, .fx-cp__list, .fx-cp__hl, .fx-cp__item { transition: none; }
}
</style>
`;export{e as default};