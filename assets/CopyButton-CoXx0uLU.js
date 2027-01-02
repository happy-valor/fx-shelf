var e=`<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 要复制到剪贴板的文本 */
    text?: string
    /** 成功状态停留毫秒数 */
    successDuration?: number
    /** 图标和文字切换毫秒数 */
    transitionDuration?: number
    /** 文字替换上下位移像素 */
    textDistance?: number
    /** 图标盒边长像素 */
    iconSize?: number
  }>(),
  { text: '', successDuration: 1600, transitionDuration: 240, textDistance: 8, iconSize: 16 },
)

const state = ref<'idle' | 'success' | 'failed'>('idle')
const labels = { idle: '复制', success: '已复制', failed: '复制失败' } as const
let timer: ReturnType<typeof setTimeout> | undefined

onBeforeUnmount(() => clearTimeout(timer))

async function copyText(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(props.text)
    return true
  } catch {
    // 无剪贴板权限或非安全上下文时退回 execCommand，按钮状态仍要能走通
    const ta = document.createElement('textarea')
    ta.value = props.text
    ta.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

async function onClick() {
  const ok = await copyText()
  // 成功期间再点只重置计时：state 不变，CSS 不会重放切换动画
  clearTimeout(timer)
  state.value = ok ? 'success' : 'failed'
  timer = setTimeout(() => (state.value = 'idle'), props.successDuration)
}
<\/script>

<template>
  <button
    type="button"
    class="fx-copy"
    :class="\`is-\${state}\`"
    :style="{
      '--dur': \`\${transitionDuration}ms\`,
      '--dist': \`\${textDistance}px\`,
      '--icon': \`\${iconSize}px\`,
    }"
    @click="onClick"
  >
    <span class="fx-copy__icons" aria-hidden="true">
      <!-- 两个错开重叠的描边方框 -->
      <svg class="fx-copy__icon fx-copy__icon--copy" viewBox="0 0 16 16" fill="none">
        <rect x="5.5" y="1.5" width="9" height="9" rx="1" stroke="currentColor" stroke-width="1" />
        <rect x="1.5" y="5.5" width="9" height="9" rx="1" stroke="currentColor" stroke-width="1" />
      </svg>
      <!-- 与复制图标同粗细的两段线：左上→左下→右上 -->
      <svg class="fx-copy__icon fx-copy__icon--check" viewBox="0 0 16 16" fill="none">
        <path d="M3 8.5 L6.2 11.8 L13 4.5" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </span>
    <!-- key 随状态换行：新行从下方进、旧行向上出，单向接力，来回切换方向都正确 -->
    <span class="fx-copy__text">
      <Transition name="fx-copy-swap">
        <span :key="state" class="fx-copy__line" :class="{ 'is-ok': state === 'success' }">{{ labels[state] }}</span>
      </Transition>
    </span>
  </button>
</template>

<style scoped>
.fx-copy {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  padding: 10px 16px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
}
.fx-copy:hover {
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 30%, var(--fx-surface, #fff));
}
.fx-copy:active {
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 45%, var(--fx-surface, #fff));
}
.fx-copy:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-copy__icons {
  position: relative;
  flex: none;
  width: var(--icon, 16px);
  height: var(--icon, 16px);
}
.fx-copy__icon {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition-property: transform, opacity;
  transition-duration: var(--dur, 240ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
/* 隐藏态预置在交接的终点方向，状态切回时同一组过渡自然反向播放 */
.fx-copy__icon--copy {
  transform: rotate(90deg) scale(0.7);
}
.fx-copy__icon--check {
  transform: rotate(-90deg) scale(0.7);
}
.fx-copy.is-idle .fx-copy__icon--copy,
.fx-copy.is-failed .fx-copy__icon--copy {
  opacity: 1;
  transform: none;
}
.fx-copy.is-success .fx-copy__icon--check {
  opacity: 1;
  transform: none;
  color: var(--fx-accent, #e5482d);
}
.fx-copy__text {
  position: relative;
  /* 按「已复制」三个字定宽，切换时按钮宽度不跳动 */
  width: 3em;
  height: 1.4em;
  text-align: center;
  white-space: nowrap;
}
.fx-copy__line {
  position: absolute;
  inset: 0;
  line-height: 1.4;
}
.fx-copy__line.is-ok {
  color: var(--fx-accent, #e5482d);
}
/* 接力式换行：旧文字总是向上退出，新文字总是从下方进来，来回切换方向一致 */
.fx-copy-swap-enter-active,
.fx-copy-swap-leave-active {
  transition-property: transform, opacity;
  transition-duration: var(--dur, 240ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-copy-swap-enter-from {
  opacity: 0;
  transform: translateY(var(--dist, 8px));
}
.fx-copy-swap-leave-to {
  opacity: 0;
  transform: translateY(calc(-1 * var(--dist, 8px)));
}
@media (prefers-reduced-motion: reduce) {
  .fx-copy__icon {
    transform: none;
    transition-property: opacity;
  }
  .fx-copy-swap-enter-from,
  .fx-copy-swap-leave-to {
    transform: none;
  }
}
</style>
`;export{e as default};