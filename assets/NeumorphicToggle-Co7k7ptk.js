var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 是否处于凹陷激活态；点击切换 */
    modelValue?: boolean
    /** 浮起与凹陷切换动画时长，单位 ms */
    duration?: number
    /** 阴影与下沉幅度，单位 px；越大浮起和凹陷越明显 */
    depth?: number
    /** 按钮圆角，单位 px */
    radius?: number
    /** 是否禁用；禁用时不响应点击，阴影保持浮起但对比降低 */
    disabled?: boolean
  }>(),
  { modelValue: false, duration: 220, depth: 14, radius: 18, disabled: false },
)

const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()

const root = ref<HTMLButtonElement>()
let ro: ResizeObserver | undefined
const abort = new AbortController()

function updateEdge() {
  const el = root.value
  if (!el) return
  const cs = getComputedStyle(el)
  const lum = (c: string) => {
    const n = c.match(/[\\d.]+/g)?.map(Number) ?? []
    return (0.2126 * n[0]! + 0.7152 * n[1]! + 0.0722 * n[2]!) / 255
  }
  // 文字色和底色几乎一样时阴影撑不出轮廓，补一条 1px 内描边
  const low = Math.abs(lum(cs.color) - lum(cs.backgroundColor)) < 0.12
  el.style.setProperty('--edge', low ? 'color-mix(in srgb, var(--fx-line, #d9dce1) 80%, transparent)' : 'transparent')
}

onMounted(() => {
  const el = root.value!
  // 高度由内容决定，观察它才能把 depth / radius 钳到高度的 1/3 和 1/2
  ro = new ResizeObserver(([entry]) => {
    el.style.setProperty('--h', \`\${entry.contentRect.height}px\`)
    updateEdge()
  })
  ro.observe(el)
  // 深浅主题靠媒体查询换 --fx-* 变量，主题切换后描边判断要重来
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateEdge, { signal: abort.signal })
})

onBeforeUnmount(() => {
  ro?.disconnect()
  abort.abort()
})
<\/script>

<template>
  <button
    ref="root"
    type="button"
    class="fx-neu"
    :class="{ 'is-on': modelValue }"
    :disabled="disabled"
    :aria-pressed="modelValue"
    :style="{ '--dur': \`\${duration}ms\`, '--depth': \`\${depth}px\`, '--radius': \`\${radius}px\` }"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span class="fx-neu__label"><slot /></span>
  </button>
</template>

<style scoped>
.fx-neu {
  --h: 0px;
  --d: min(var(--depth), calc(var(--h) * 0.333));
  --r: min(var(--radius), calc(var(--h) * 0.5));
  --edge: transparent;
  /* 暗影用文字色低透明度；亮影用底色向文字色调出的中间色，深浅主题都可见 */
  --ink-soft: color-mix(in srgb, var(--fx-ink, #16181d) 16%, transparent);
  --glow-soft: color-mix(in srgb, color-mix(in srgb, var(--fx-surface, #fff) 50%, var(--fx-ink, #16181d)) 13%, transparent);
  --in-ink: color-mix(in srgb, var(--fx-ink, #16181d) 26%, transparent);
  --in-lift: color-mix(in srgb, color-mix(in srgb, var(--fx-surface, #fff) 40%, var(--fx-ink, #16181d)) 32%, transparent);

  padding: 12px 22px;
  border: 0;
  border-radius: var(--r);
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transform: translateY(0);
  /* 两层都保持 5 个阴影槽位，透明度换色才能平滑补间；中途反转从当前值继续 */
  box-shadow:
    calc(var(--d) * 0.8) calc(var(--d) * 0.8) calc(var(--d) * 1.6) 0 var(--ink-soft),
    calc(var(--d) * -0.8) calc(var(--d) * -0.8) calc(var(--d) * 1.6) 0 var(--glow-soft),
    0 0 0 0 transparent,
    0 0 0 0 transparent,
    inset 0 0 0 1px var(--edge);
  transition:
    transform var(--dur) cubic-bezier(0.2, 0.7, 0.2, 1),
    box-shadow var(--dur) cubic-bezier(0.2, 0.7, 0.2, 1);
}
.fx-neu__label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transform: translateY(0);
  transition: transform var(--dur) cubic-bezier(0.2, 0.7, 0.2, 1);
}
.fx-neu.is-on {
  transform: translateY(calc(var(--d) * 0.28));
  box-shadow:
    0 0 0 0 transparent,
    0 0 0 0 transparent,
    inset calc(var(--d) * -0.7) calc(var(--d) * -0.7) calc(var(--d) * 1.4) 0 var(--in-ink),
    inset calc(var(--d) * 0.7) calc(var(--d) * 0.7) calc(var(--d) * 1.4) 0 var(--in-lift),
    inset 0 0 0 1px var(--edge);
}
.fx-neu.is-on .fx-neu__label {
  transform: translateY(calc(var(--d) * 0.12));
}
.fx-neu:focus-visible {
  outline: 2px solid var(--fx-line, #d9dce1);
  outline-offset: 2px;
}
.fx-neu:disabled {
  cursor: not-allowed;
  --ink-soft: color-mix(in srgb, var(--fx-ink, #16181d) 7%, transparent);
  --glow-soft: transparent;
}
@media (prefers-reduced-motion: reduce) {
  .fx-neu,
  .fx-neu__label {
    transition: none;
  }
}
</style>
`;export{e as default};