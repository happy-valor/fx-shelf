var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 选项列表，按顺序显示 */
    options?: string[]
    /** 未选择时框内显示的文字 */
    placeholder?: string
    /** 菜单展开和收起时长，单位 ms */
    openDuration?: number
    /** 框内旧值退场、新值入场的时长，单位 ms */
    textSwapDuration?: number
    /** 菜单最多完整显示的选项数，超出后内部滚动 */
    maxVisible?: number
    /** 初始选中值，空字符串表示未选择 */
    value?: string
    /** 禁用选择框，点击无响应 */
    disabled?: boolean
  }>(),
  {
    options: () => ['待处理', '进行中', '已完成'],
    placeholder: '请选择',
    openDuration: 220,
    textSwapDuration: 180,
    maxVisible: 6,
    value: '',
    disabled: false,
  },
)

const ITEM_H = 36

const root = ref<HTMLDivElement>()
const trigger = ref<HTMLButtonElement>()
const menu = ref<HTMLDivElement>()
const open = ref(false)
const dropUp = ref(false)
const selected = ref(props.value)

const hasValue = computed(() => selected.value !== '')
const display = computed(() => (hasValue.value ? selected.value : props.placeholder))
// 固定高度才有内部滚动；空选项也算一行，保证「无选项」占位撑得出来
const menuMax = computed(
  () => Math.min(Math.max(props.options.length, 1), Math.max(props.maxVisible, 1)) * ITEM_H + 8,
)

function toggle() {
  if (props.disabled) return
  if (open.value) {
    open.value = false
    return
  }
  // 下方空间不够就反过来贴着框上边缘展开，收起时才沿原路回位
  const el = menu.value
  const box = trigger.value?.getBoundingClientRect()
  if (el && box) {
    const h = el.getBoundingClientRect().height
    dropUp.value = box.bottom + h + 10 > window.innerHeight && box.top > h + 10
  }
  open.value = true
  // 打开后把选中项滚进可见范围，否则超过 maxVisible 时高亮可能在滚动区外
  nextTick(() => {
    const m = menu.value
    const a = m?.querySelector<HTMLElement>('.fx-sd__opt.is-active')
    if (m && a) m.scrollTop = Math.max(0, a.offsetTop - (m.clientHeight - a.offsetHeight) / 2)
  })
}

function choose(opt: string) {
  selected.value = opt
  open.value = false
}

function onDocDown(e: PointerEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) {
    open.value = false
    trigger.value?.focus()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocDown)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocDown)
  document.removeEventListener('keydown', onKeydown)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-sd"
    :class="{ 'is-open': open, 'is-up': dropUp }"
    :style="{ '--open-dur': \`\${openDuration}ms\`, '--swap-dur': \`\${textSwapDuration}ms\` }"
  >
    <button
      ref="trigger"
      type="button"
      class="fx-sd__trigger"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggle"
    >
      <span class="fx-sd__slot">
        <!-- key 换新值：旧文字上滑退场、新文字下方滑入，连续换值时旧动画直接让位 -->
        <Transition name="fx-sd-swap">
          <span :key="display" class="fx-sd__text" :class="{ 'is-placeholder': !hasValue }">{{ display }}</span>
        </Transition>
      </span>
      <svg class="fx-sd__arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
        <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <div ref="menu" class="fx-sd__menu" role="listbox" :style="{ maxHeight: \`\${menuMax}px\` }">
      <button
        v-for="(opt, i) in options"
        :key="i"
        type="button"
        role="option"
        class="fx-sd__opt"
        :class="{ 'is-active': opt === selected }"
        :aria-selected="opt === selected"
        :style="{ transitionDelay: open && i < 6 ? \`\${i * 24}ms\` : '0ms' }"
        @click="choose(opt)"
      >
        <span>{{ opt }}</span>
        <svg v-if="opt === selected" class="fx-sd__check" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M2.5 6.5 5 9 9.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <div v-if="!options.length" class="fx-sd__empty">无选项</div>
    </div>
  </div>
</template>

<style scoped>
.fx-sd { position: relative; display: inline-block; max-width: 100%; }
.fx-sd__trigger {
  display: flex; align-items: center; gap: 10px;
  width: 100%; min-width: 140px; box-sizing: border-box; padding: 9px 12px;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px;
  background: var(--fx-surface, #fff); color: var(--fx-ink, #16181d);
  font: inherit; text-align: left; cursor: pointer;
  transition: border-color var(--open-dur, 220ms) ease;
}
.fx-sd__trigger:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--fx-ink, #16181d) 35%, var(--fx-line, #d9dce1));
}
.fx-sd.is-open .fx-sd__trigger { border-color: var(--fx-accent, #e5482d); }
.fx-sd__trigger:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-sd__trigger:disabled {
  cursor: not-allowed;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent);
  background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff));
}
.fx-sd__slot { position: relative; flex: 1; height: 1.4em; overflow: hidden; }
.fx-sd__text {
  position: absolute; inset: 0;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.fx-sd__text.is-placeholder { color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent); }
.fx-sd-swap-enter-active, .fx-sd-swap-leave-active {
  transition: transform var(--swap-dur, 180ms) ease, opacity var(--swap-dur, 180ms) ease;
}
.fx-sd-swap-enter-from { transform: translateY(110%); opacity: 0; }
.fx-sd-swap-leave-to { transform: translateY(-110%); opacity: 0; }
.fx-sd__arrow {
  flex: none; color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  transition: transform var(--open-dur, 220ms) ease;
}
.fx-sd.is-open .fx-sd__arrow { transform: rotate(180deg); }
.fx-sd__menu {
  position: absolute; left: 0; right: 0; top: calc(100% + 6px); z-index: 10;
  box-sizing: border-box; padding: 4px; overflow-y: auto;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px;
  background: var(--fx-surface, #fff); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
  clip-path: inset(0 0 100% 0); visibility: hidden;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--fx-line, #d9dce1) 90%, transparent) transparent;
  transition: clip-path var(--open-dur, 220ms) cubic-bezier(0.2, 0.8, 0.3, 1), visibility 0s linear var(--open-dur, 220ms);
}
.fx-sd.is-open .fx-sd__menu {
  clip-path: inset(0 0 0 0); visibility: visible; transition-delay: 0s, 0s;
}
.fx-sd.is-up .fx-sd__menu { top: auto; bottom: calc(100% + 6px); clip-path: inset(100% 0 0 0); }
.fx-sd.is-up.is-open .fx-sd__menu { clip-path: inset(0 0 0 0); }
.fx-sd__opt {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  width: 100%; height: 36px; box-sizing: border-box; padding: 0 10px;
  border: 0; border-radius: 6px; background: none;
  color: var(--fx-ink, #16181d); font: inherit; text-align: left; cursor: pointer;
  opacity: 0; transform: translateY(-8px);
  transition: opacity var(--open-dur, 220ms) ease, transform var(--open-dur, 220ms) ease, background-color 120ms ease;
}
.fx-sd.is-open .fx-sd__opt { opacity: 1; transform: none; }
.fx-sd__opt:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 7%, transparent); }
.fx-sd__opt.is-active {
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 14%, var(--fx-surface, #fff));
  color: var(--fx-accent, #e5482d);
}
.fx-sd__opt:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: -2px; }
.fx-sd__check { flex: none; }
.fx-sd__empty {
  height: 36px; line-height: 36px; text-align: center;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .fx-sd__trigger, .fx-sd__arrow, .fx-sd__opt,
  .fx-sd-swap-enter-active, .fx-sd-swap-leave-active { transition: none; }
  .fx-sd__menu { transition: visibility 0s; }
  .fx-sd-swap-enter-from, .fx-sd-swap-leave-to { transform: none; opacity: 1; }
}
</style>
`;export{e as default};