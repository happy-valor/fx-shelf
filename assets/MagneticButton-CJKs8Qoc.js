var e=`<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 按钮跟随指针的幅度，0 不动，1 完全贴着指针 */
    strength?: number
    /** 文字比按钮多走的幅度，拉出前后层次 */
    labelStrength?: number
    disabled?: boolean
  }>(),
  { strength: 0.3, labelStrength: 0.15, disabled: false },
)

const root = ref<HTMLButtonElement>()
let frame = 0

function setOffset(x: number, y: number) {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    const el = root.value
    if (!el) return
    el.style.setProperty('--x', \`\${x * props.strength}px\`)
    el.style.setProperty('--y', \`\${y * props.strength}px\`)
    el.style.setProperty('--lx', \`\${x * props.labelStrength}px\`)
    el.style.setProperty('--ly', \`\${y * props.labelStrength}px\`)
  })
}

function onMove(e: PointerEvent) {
  if (props.disabled || e.pointerType === 'touch') return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  setOffset(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
}

onBeforeUnmount(() => cancelAnimationFrame(frame))
<\/script>

<template>
  <!-- 外层不动，只负责感应指针；动的是里面的按钮，避免按钮跑开后丢失悬停 -->
  <span class="fx-magnetic" @pointermove="onMove" @pointerleave="setOffset(0, 0)">
    <button ref="root" type="button" class="fx-magnetic__btn" :disabled="disabled">
      <span class="fx-magnetic__label"><slot /></span>
    </button>
  </span>
</template>

<style scoped>
.fx-magnetic {
  display: inline-block;
  padding: 18px;
}
.fx-magnetic__btn {
  padding: 14px 28px;
  border: 0;
  border-radius: 999px;
  background: var(--fx-ink, #16181d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transform: translate(var(--x, 0), var(--y, 0));
  transition: transform 0.45s cubic-bezier(0.2, 1.4, 0.4, 1);
}
.fx-magnetic__label {
  display: inline-block;
  transform: translate(var(--lx, 0), var(--ly, 0));
  transition: transform 0.45s cubic-bezier(0.2, 1.4, 0.4, 1);
}
.fx-magnetic__btn:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-magnetic__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .fx-magnetic__btn,
  .fx-magnetic__label {
    transform: none;
    transition: none;
  }
}
</style>
`;export{e as default};