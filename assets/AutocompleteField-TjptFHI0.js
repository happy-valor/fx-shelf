var e=`<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** 候选词列表，按大小写不敏感前缀匹配，取第一个匹配项 */
    candidates?: string[]
    /** 至少输入几个字符后才显示灰字建议 */
    minChars?: number
    /** 灰字建议相对文字色的透明度 */
    ghostOpacity?: number
    /** 按 Tab 接受建议时，灰字变实和下划线扫过的时长，单位 ms */
    acceptDuration?: number
    /** 接受后输入框强调色高亮保持时长，单位 ms */
    highlightDuration?: number
  }>(),
  { candidates: () => [], minChars: 2, ghostOpacity: 0.45, acceptDuration: 220, highlightDuration: 240 },
)

const field = ref<HTMLInputElement>()
const mirror = ref<HTMLSpanElement>()
const ghost = ref('')
const ghostX = ref(0)
const ghostW = ref(0)
const sweep = ref<{ x: number; w: number } | null>(null)
const accepting = ref(false)
const highlighted = ref(false)
// 退场时长随场景变（改字 120 / Esc 140 / 失焦 160），先写进 --fx-out 再清灰字
const outMs = ref(120)
let full = ''
let composing = false
const timers = new Set<ReturnType<typeof setTimeout>>()

function later(ms: number, fn: () => void) {
  const id = setTimeout(() => { timers.delete(id); fn() }, ms)
  timers.add(id)
}

// 用隐藏镜像量文本宽度：字体跟输入框一样从外层继承，比 canvas 更准
function widthOf(text: string) {
  const m = mirror.value
  if (!m) return 0
  m.textContent = text
  return m.offsetWidth
}

function update(out = 120) {
  if (accepting.value) return
  const el = field.value
  if (!el) return
  const value = el.value
  const atEnd = (el.selectionStart ?? value.length) === value.length
  let suffix = ''
  if (atEnd && !composing && !el.disabled && value.length >= props.minChars) {
    const cand = props.candidates.find((c) => c.toLowerCase().startsWith(value.toLowerCase()))
    if (cand) {
      suffix = cand.slice(value.length)
      if (suffix) {
        const textW = widthOf(value)
        const pad = Number.parseFloat(getComputedStyle(el).paddingLeft) || 0
        ghostX.value = pad + textW
        ghostW.value = widthOf(cand) - textW
        full = cand
      }
    }
  }
  outMs.value = out
  ghost.value = suffix
}

function hide(out: number) {
  if (!ghost.value) return
  outMs.value = out
  ghost.value = ''
}

// 输入法合成期间挂起建议；包成函数是为了绕开模板里直接赋值被 TS 收窄成字面量类型
function setComposing(v: boolean) {
  composing = v
}

function accept() {
  const el = field.value
  if (!el || !ghost.value) return
  const x = ghostX.value
  const w = ghostW.value
  el.value = full
  el.setSelectionRange(full.length, full.length)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ghost.value = ''
    return
  }
  accepting.value = true
  sweep.value = { x, w }
  highlighted.value = true
  // 灰字保持原位，只把颜色过渡到文字色；结束后瞬间收掉，让它并入真实文字
  later(props.acceptDuration, () => {
    accepting.value = false
    outMs.value = 0
    ghost.value = ''
  })
  later(props.highlightDuration, () => {
    highlighted.value = false
  })
  later(props.acceptDuration + 160, () => {
    sweep.value = null
  })
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Tab' && ghost.value && !accepting.value) {
    e.preventDefault()
    accept()
  } else if (e.key === 'Escape') {
    hide(140)
  }
}

onBeforeUnmount(() => { for (const t of timers) clearTimeout(t) })
<\/script>

<template>
  <div class="fx-ac" :class="{ 'fx-ac--hl': highlighted }" :style="{ '--fx-out': \`\${outMs}ms\` }">
    <input
      ref="field" type="text" class="fx-ac__field" autocomplete="off" spellcheck="false" v-bind="$attrs"
      @input="update()" @keydown="onKeydown" @focus="update(160)" @blur="hide(160)" @click="update()" @keyup="update()"
      @compositionstart="setComposing(true)" @compositionend="setComposing(false); update()"
    />
    <Transition name="fx-ghost">
      <span
        v-if="ghost"
        :key="\`\${ghost}@\${ghostX}\`"
        class="fx-ac__ghost"
        :class="{ 'fx-ac__ghost--solid': accepting }"
        :style="{ left: \`\${ghostX}px\`, '--fx-op': ghostOpacity, '--fx-cd': \`\${acceptDuration}ms\` }"
        aria-hidden="true"
      >{{ ghost }}</span>
    </Transition>
    <span v-if="sweep" class="fx-ac__sweep" aria-hidden="true" :style="{ left: \`\${sweep.x}px\`, width: \`\${sweep.w}px\`, '--fx-sd': \`\${acceptDuration}ms\` }"></span>
    <span ref="mirror" class="fx-ac__measure" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.fx-ac {
  position: relative;
  display: block;
  max-width: 100%;
  overflow: hidden;
}
.fx-ac__field {
  width: 100%;
  padding: 10px 2px;
  border: 0;
  border-bottom: 2px solid var(--fx-line, #d9dce1);
  border-radius: 0;
  background: transparent;
  color: var(--fx-ink, #16181d);
  caret-color: var(--fx-accent, #e5482d);
  font: inherit;
  line-height: 1.5;
  transition: border-bottom-color 160ms ease-out;
}
.fx-ac__field::placeholder {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.fx-ac__field:focus-visible,
.fx-ac--hl .fx-ac__field {
  border-bottom-color: var(--fx-accent, #e5482d);
}
.fx-ac__field:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.fx-ac__ghost {
  position: absolute;
  top: 0;
  bottom: 2px;
  display: flex;
  align-items: center;
  white-space: pre;
  pointer-events: none;
  color: color-mix(in srgb, var(--fx-ink, #16181d) calc(var(--fx-op, 0.45) * 100%), transparent);
  transition: color var(--fx-cd, 220ms) ease-out;
}
.fx-ac__ghost--solid {
  color: var(--fx-ink, #16181d);
}
.fx-ghost-enter-active {
  transition: opacity 160ms ease-out, transform 160ms ease-out;
}
.fx-ghost-enter-from {
  opacity: 0;
  transform: translateX(-4px);
}
.fx-ghost-leave-active {
  transition: opacity var(--fx-out, 120ms) ease-in, transform var(--fx-out, 120ms) ease-in;
}
.fx-ghost-leave-to {
  opacity: 0;
  transform: translateX(-4px);
}
.fx-ac__sweep {
  position: absolute;
  bottom: 0;
  height: 2px;
  background: var(--fx-accent, #e5482d);
  transform-origin: left center;
  pointer-events: none;
  animation:
    fx-ac-sweep var(--fx-sd, 220ms) cubic-bezier(0.2, 0.8, 0.2, 1) forwards,
    fx-ac-fade 160ms ease-out var(--fx-sd, 220ms) forwards;
}
@keyframes fx-ac-sweep {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
@keyframes fx-ac-fade {
  from { opacity: 1; }
  to { opacity: 0; }
}
.fx-ac__measure {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  white-space: pre;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .fx-ac__field,
  .fx-ac__ghost {
    transition: none;
  }
  .fx-ghost-enter-active {
    transition: none;
  }
  .fx-ghost-enter-from {
    opacity: 1;
    transform: none;
  }
  .fx-ghost-leave-active {
    display: none;
  }
  .fx-ac__sweep {
    animation: none;
  }
}
</style>
`;export{e as default};