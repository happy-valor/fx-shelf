var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 是否展开导航面板 */
    modelValue?: boolean
    /** 展开后导航面板宽度（px） */
    expandedWidth?: number
    /** 收起时图标条宽度（px） */
    collapsedWidth?: number
    /** 玻璃面板背景不透明度，0 到 1 */
    glassOpacity?: number
    /** 展开回弹超出宽度（px），0 表示不回弹 */
    rebound?: number
  }>(),
  { modelValue: false, expandedWidth: 260, collapsedWidth: 64, glassOpacity: 0.78, rebound: 12 },
)
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const RAIL = ['首页', '搜索', '设置', '用户']
const MENU = ['个人资料', '安全', '账单', '通知']
const EASE_OPEN = 'cubic-bezier(0.22, 1.12, 0.36, 1)'

const active = ref(0)
// 宽度过渡由 JS 分段驱动：CSS transition 被中断时从当前值反向续接，快速连点不跳回起点
const width = ref(props.modelValue ? props.expandedWidth : props.collapsedWidth)
const dur = ref(240)
const ease = ref(EASE_OPEN)
// closing 让内容先向左 8px 淡出，复位到起始的 -12px 时已不可见
const phase = ref<'open' | 'closing' | 'idle'>(props.modelValue ? 'open' : 'idle')

let vw = 1024
let reduced = false
let timers: ReturnType<typeof setTimeout>[] = []
const clear = () => (timers.forEach(clearTimeout), (timers = []))

// 视口比 expandedWidth 窄时留 16px，面板不超出屏幕
const maxW = computed(() => Math.min(props.expandedWidth, vw - 16))

watch(
  () => props.modelValue,
  (open) => {
    clear()
    if (open) {
      phase.value = 'open'
      if (reduced) {
        width.value = maxW.value
        dur.value = 120
        return
      }
      width.value = maxW.value + props.rebound
      dur.value = 374
      ease.value = EASE_OPEN
      timers.push(setTimeout(() => ((width.value = maxW.value), (dur.value = 146)), 374))
    } else {
      phase.value = 'closing'
      if (reduced) {
        width.value = props.collapsedWidth
        dur.value = 120
        return
      }
      // 内容 160ms 淡出后宽度才开始收，两段不叠
      timers.push(
        setTimeout(() => ((width.value = props.collapsedWidth), (dur.value = 240)), 160),
        setTimeout(() => (phase.value = 'idle'), 160),
      )
    }
  },
)

function itemStyle(i: number) {
  if (phase.value === 'open')
    return reduced ? { transitionDuration: '120ms' } : { transitionDuration: '320ms', transitionDelay: \`\${80 + i * 40}ms\` }
  if (phase.value === 'closing') return { transitionDuration: reduced ? '120ms' : '160ms' }
  return {}
}

function onResize() {
  vw = window.innerWidth
  if (props.modelValue) width.value = maxW.value
}

onMounted(() => {
  vw = window.innerWidth
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (props.modelValue) width.value = maxW.value
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
<\/script>

<template>
  <aside class="fx-glass" :class="{ 'is-open': modelValue, 'is-closing': phase === 'closing' }"
    :style="{ width: width + 'px', '--g': glassOpacity, transitionDuration: dur + 'ms', transitionTimingFunction: ease }">
    <button type="button" class="fx-glass__toggle" :aria-expanded="modelValue" :aria-label="modelValue ? '收起导航' : '展开导航'"
      @click="emit('update:modelValue', !modelValue)">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
    <div class="fx-glass__rail">
      <button v-for="(label, i) in RAIL" :key="label" type="button" class="fx-glass__icon" :aria-label="label" @click="!modelValue && emit('update:modelValue', true)">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="i === 0" d="M4 11l8-7 8 7M6.5 9.5V19h11V9.5" />
          <g v-else-if="i === 1"><circle cx="11" cy="11" r="6" /><path d="M15.5 15.5L20 20" /></g>
          <g v-else-if="i === 2"><circle cx="12" cy="12" r="3.2" /><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M18 6l-2.1 2.1M8.1 15.9L6 18" /></g>
          <g v-else><circle cx="12" cy="9" r="3.5" /><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" /></g>
        </svg>
      </button>
    </div>
    <div class="fx-glass__body" :style="{ width: maxW + 'px', visibility: phase === 'idle' ? 'hidden' : 'visible' }">
      <div class="fx-glass__item fx-glass__brand" :style="itemStyle(0)">Acme 控制台</div>
      <label class="fx-glass__item fx-glass__search" :style="itemStyle(1)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="M15.5 15.5L20 20" /></svg>
        <input type="search" placeholder="搜索设置项" aria-label="搜索设置项" />
      </label>
      <nav class="fx-glass__item fx-glass__list" :style="itemStyle(2)">
        <button v-for="(item, i) in MENU" :key="item" type="button" class="fx-glass__menu" :class="{ 'is-active': active === i }" @click="active = i">{{ item }}</button>
      </nav>
    </div>
  </aside>
</template>

<style scoped>
.fx-glass {
  position: absolute;
  left: 0; top: 0; bottom: 0;
  display: flex; flex-direction: column;
  padding: 10px; overflow: hidden;
  color: var(--fx-ink, #16181d);
  background: color-mix(in srgb, var(--fx-surface, #fff) calc(var(--g, 0.78) * 100%), transparent);
  backdrop-filter: blur(18px);
  border-right: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 18%, transparent);
  box-shadow: 12px 0 32px rgb(0 0 0 / 0.12), inset 0 1px 0 color-mix(in srgb, var(--fx-surface, #fff) 35%, transparent);
  transition-property: width;
}
.fx-glass button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; }
.fx-glass__toggle { flex: none; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 10px; transition: background-color 0.2s; }
.fx-glass__toggle:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, transparent); }
.fx-glass__toggle svg { transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1); }
.fx-glass.is-open .fx-glass__toggle svg { transform: rotate(180deg); }
/* 图标条脱离文档流，展开隐藏它时不会把下面的内容区挤成 0 高 */
.fx-glass__rail { position: absolute; top: 62px; left: 10px; display: flex; flex-direction: column; gap: 6px; transition: opacity 0.3s, visibility 0s linear 0.3s; }
.fx-glass.is-open .fx-glass__rail { opacity: 0; visibility: hidden; }
.fx-glass__icon { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 10px; color: color-mix(in srgb, var(--fx-ink, #16181d) 75%, transparent); transition: background-color 0.2s; }
.fx-glass__icon:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, transparent); }
.fx-glass__body { flex: 1; min-height: 0; margin-top: 16px; padding-right: 6px; display: flex; flex-direction: column; gap: 12px; }
.fx-glass__item { opacity: 0; transform: translateX(-12px); transition-property: opacity, transform; transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
.fx-glass.is-open .fx-glass__item { opacity: 1; transform: translateX(0); }
.fx-glass.is-closing .fx-glass__item { opacity: 0; transform: translateX(-8px); }
.fx-glass__brand { font-size: 15px; font-weight: 600; white-space: nowrap; }
.fx-glass__search { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border-radius: 9px; border: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 55%, transparent); background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, transparent); color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent); }
.fx-glass__search input { flex: 1; min-width: 0; border: 0; background: none; font: inherit; color: var(--fx-ink, #16181d); }
.fx-glass__search input:focus-visible { outline: none; }
.fx-glass__search:focus-within { border-color: var(--fx-accent, #e5482d); }
.fx-glass__search input::placeholder { color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent); }
.fx-glass__list { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent) transparent; }
.fx-glass__menu { position: relative; width: 100%; text-align: left; padding: 9px 12px; border-radius: 8px; transition: background-color 0.2s; }
.fx-glass__menu:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, transparent); }
.fx-glass__menu.is-active { color: var(--fx-accent, #e5482d); background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, transparent); }
.fx-glass__menu.is-active::before { content: ''; position: absolute; left: 2px; top: 8px; bottom: 8px; width: 3px; border-radius: 2px; background: color-mix(in srgb, var(--fx-accent, #e5482d) 70%, transparent); }
.fx-glass__toggle:focus-visible, .fx-glass__icon:focus-visible, .fx-glass__menu:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  /* 减弱动态：取消滑入滑出和错开，只留透明度和宽度变化 */
  .fx-glass__item { transform: none !important; transition-duration: 120ms !important; transition-delay: 0ms !important; }
  .fx-glass__toggle svg, .fx-glass__rail { transition: none; }
}
</style>
`;export{e as default};