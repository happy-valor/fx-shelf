var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 最多允许添加的标签数量，达到上限后添加按钮禁用 */
    maxTags?: number
    /** 标签之间的间距，单位 px，新增和删除补位时保持该间距 */
    gap?: number
    /** 新增标签展开出现所需时长，单位毫秒 */
    enterDuration?: number
    /** 删除标签收拢消失所需时长，单位毫秒 */
    exitDuration?: number
    /** 初始标签列表 */
    initialTags?: string[]
    /** 输入框初始内容，模拟作者打了没点添加的那半截标签 */
    initialDraft?: string
  }>(),
  { maxTags: 8, gap: 8, enterDuration: 240, exitDuration: 180, initialTags: () => [], initialDraft: '' },
)

// 添加按钮在组件内部，属性透传要落在它身上，外层挂 [data-fx-target] 才点得着
defineOptions({ inheritAttrs: false })

type Chip = { id: number; text: string; leaving: boolean; fresh: boolean }
let seq = 0
const chips = ref<Chip[]>(props.initialTags.map((text) => ({ id: ++seq, text, leaving: false, fresh: false })))
const draft = ref(props.initialDraft)
const list = ref<HTMLElement>()
const atMax = computed(() => chips.value.filter((c) => !c.leaving).length >= props.maxTags)

// FLIP 补位时长不对外开放：260ms 要跟新增 240ms、删除 180ms 搭在一起才顺
const FLIP_MS = 260
const flipAnims = new Map<number, Animation>()
const timers = new Set<number>()
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function chipEl(id: number) {
  return list.value?.querySelector<HTMLElement>(\`[data-chip="\${id}"]\`) ?? null
}

/** 改布局前记下每个标签当前视觉位置（含进行中的动画位移），作为新一轮补位的起点 */
function snapshot() {
  const m = new Map<number, DOMRect>()
  chips.value.forEach((c) => { const el = chipEl(c.id); if (el) m.set(c.id, el.getBoundingClientRect()) })
  return m
}

function add() {
  const text = draft.value.trim()
  const live = chips.value.filter((c) => !c.leaving)
  if (!text || live.some((c) => c.text === text) || live.length >= props.maxTags) return
  const chip: Chip = { id: ++seq, text, leaving: false, fresh: true }
  commit(() => (chips.value = [...chips.value, chip]), chip.id)
  draft.value = ''
}

function remove(id: number) {
  if (reduced()) {
    chips.value = chips.value.filter((c) => c.id !== id)
    return
  }
  commit(() => chips.value.forEach((c) => { if (c.id === id) c.leaving = true }), undefined, id)
  const t = window.setTimeout(() => { timers.delete(t); chips.value = chips.value.filter((c) => c.id !== id) }, props.exitDuration + 80)
  timers.add(t)
}

function commit(mutate: () => void, addedId?: number, leavingId?: number) {
  const firsts = snapshot()
  const base = list.value?.getBoundingClientRect()
  mutate()
  void nextTick().then(() => {
    if (!list.value || !base) return
    const noMotion = reduced()
    for (const c of chips.value) {
      const el = chipEl(c.id)
      if (!el) continue
      // 上一轮补位中断掉，snapshot 量的是视觉位置，接着当新起点用，不跳变
      flipAnims.get(c.id)?.cancel(); flipAnims.delete(c.id)
      if (noMotion) {
        c.fresh = false
        el.style.visibility = ''
        continue
      }
      if (leavingId === c.id) {
        const r = firsts.get(c.id)!
        // 摘出文档流钉在原位：它收拢不再挤压别人，别人的补位交给下面的 FLIP
        Object.assign(el.style, { left: \`\${r.left - base.left}px\`, top: \`\${r.top - base.top}px\`, width: \`\${r.width}px\` })
        el.animate(
          [{ width: \`\${r.width}px\`, opacity: 1, transform: 'scale(1)' }, { width: \`\${r.width}px\`, opacity: 0, transform: 'scale(0.82)', offset: 0.5 }, { width: '0px', opacity: 0, transform: 'scale(0.82)' }],
          { duration: props.exitDuration, easing: 'ease-in', fill: 'forwards' },
        )
        continue
      }
      const natural = el.getBoundingClientRect()
      if (addedId === c.id) {
        const w = natural.width
        const half = Math.round(props.enterDuration / 2)
        c.fresh = false
        el.style.visibility = ''
        el.animate(
          [{ width: '0px', marginRight: '0px', opacity: 0, transform: 'scale(0.82)' }, { width: \`\${w}px\`, marginRight: \`\${props.gap}px\`, opacity: 1, transform: 'scale(1)' }],
          { duration: props.enterDuration, easing: 'ease-out' },
        )
        // 文字后半段才淡入：先见胶囊撑开，字再落进来
        el.querySelector('.fx-tag__text')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: half, delay: half, easing: 'ease-out', fill: 'backwards' })
        continue
      }
      const first = firsts.get(c.id)
      if (!first) continue
      const dx = first.left - natural.left
      const dy = first.top - natural.top
      if (dx || dy) flipAnims.set(c.id, el.animate([{ transform: \`translate(\${dx}px, \${dy}px)\` }, { transform: 'none' }], { duration: FLIP_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }))
    }
  })
}

onBeforeUnmount(() => { timers.forEach(clearTimeout); flipAnims.forEach((a) => a.cancel()) })
<\/script>

<template>
  <div class="fx-tag" :style="{ '--fx-tag-gap': \`\${gap}px\` }">
    <div class="fx-tag__row">
      <input v-model="draft" class="fx-tag__input" type="text" placeholder="输入标签后点添加" aria-label="新标签" @keydown.enter="add" />
      <button v-bind="$attrs" type="button" class="fx-tag__add" :disabled="atMax" @click="add">添加</button>
    </div>
    <div ref="list" class="fx-tag__list">
      <span v-for="c in chips" :key="c.id" class="fx-tag__chip" :class="{ 'is-leaving': c.leaving }" :data-chip="c.id" :aria-hidden="c.leaving || undefined" :style="c.fresh ? { visibility: 'hidden' } : undefined">
        <span class="fx-tag__text">{{ c.text }}</span>
        <button type="button" class="fx-tag__del" :aria-label="\`删除标签 \${c.text}\`" @click="remove(c.id)">×</button>
      </span>
    </div>
  </div>
</template>

<style scoped>
.fx-tag {
  --fx-tag-h: 34px;
  width: min(340px, 100%);
  display: grid;
  gap: calc(var(--fx-tag-gap) + 4px);
  color: var(--fx-ink, #16181d);
}
.fx-tag__row {
  display: flex;
  gap: var(--fx-tag-gap);
}
.fx-tag__input {
  flex: 1 1 auto;
  min-width: 0;
  height: var(--fx-tag-h);
  padding: 0 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
}
.fx-tag__input::placeholder {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent);
}
.fx-tag__add {
  height: var(--fx-tag-h);
  padding: 0 18px;
  border: 0;
  border-radius: 8px;
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.fx-tag__add:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.fx-tag__list {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  /* 空列表也留两行高度：删到只剩一两枚时，上面的输入框和按钮不跟着上下跳 */
  min-height: calc(var(--fx-tag-h) * 2 + var(--fx-tag-gap));
}
.fx-tag__chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: var(--fx-tag-h);
  padding: 0 6px 0 14px;
  margin: 0 var(--fx-tag-gap) var(--fx-tag-gap) 0;
  border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 14%, var(--fx-surface, #fff));
  border-radius: 999px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff));
  transform-origin: left center;
  overflow: hidden;
}
.fx-tag__chip.is-leaving {
  position: absolute;
  margin: 0;
}
.fx-tag__text {
  max-width: 120px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 14px;
}
.fx-tag__del {
  flex: none;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}
.fx-tag__del:hover {
  color: var(--fx-ink, #16181d);
  background: color-mix(in srgb, var(--fx-ink, #16181d) 10%, transparent);
}
.fx-tag__input:focus-visible,
.fx-tag__add:focus-visible,
.fx-tag__del:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-tag__del {
    transition: none;
  }
}
</style>
`;export{e as default};