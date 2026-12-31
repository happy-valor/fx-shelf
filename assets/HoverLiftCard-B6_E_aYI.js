var e=`<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 卡片主体抬起的距离，单位 px */
    lift?: number
    /** 卡片抬升和说明补入的动画时长，单位 ms */
    duration?: number
    /** 底部说明条展开高度，单位 px */
    revealHeight?: number
    /** 阴影强度，0 表示关闭阴影，1 表示标准阴影 */
    shadowDepth?: number
  }>(),
  { lift: 16, duration: 280, revealHeight: 56, shadowDepth: 1 },
)

const active = ref(false)

const vars = computed(() => ({
  '--lift': \`\${props.lift}px\`,
  '--dur': \`\${props.duration}ms\`,
  // 说明条最多占卡片高度的 45%，卡片矮时不会盖住主体
  '--reveal': \`min(\${props.revealHeight}px, 45%)\`,
  '--depth': \`\${props.shadowDepth}\`,
}))

// 触屏没有稳定 hover，忽略 touch 的 pointer 事件；键盘靠 focus-visible 触发同一状态
function onEnter(e: PointerEvent) {
  if (e.pointerType !== 'touch') active.value = true
}
function onLeave(e: PointerEvent) {
  if (e.pointerType !== 'touch') active.value = false
}
function onFocus(e: FocusEvent) {
  if ((e.target as HTMLElement).matches(':focus-visible')) active.value = true
}
<\/script>

<template>
  <!-- 整张卡用 button，键盘能走到，focus-visible 和 hover 走同一套状态 -->
  <button
    type="button"
    class="fx-lift"
    :class="{ 'is-active': active }"
    :style="vars"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @focus="onFocus"
    @blur="active = false"
  >
    <span class="fx-lift__body"><slot /></span>
    <span class="fx-lift__reveal">
      <span class="fx-lift__note"><slot name="note" /></span>
    </span>
  </button>
</template>

<style scoped>
.fx-lift {
  --shadow-rest:
    0 1px 2px color-mix(in srgb, var(--fx-ink, #16181d) calc(12% * var(--depth)), transparent),
    0 3px calc(8px * var(--depth)) color-mix(in srgb, var(--fx-ink, #16181d) calc(10% * var(--depth)), transparent);
  --shadow-raised:
    0 2px 4px color-mix(in srgb, var(--fx-ink, #16181d) calc(12% * var(--depth)), transparent),
    0 14px calc(34px * var(--depth)) color-mix(in srgb, var(--fx-ink, #16181d) calc(18% * var(--depth)), transparent);
  --up: 0px;
  --bar-y: 100%;
  --bar-o: 0;
  --note-y: 8px;
  --note-o: 0;
  /* 离开时收回比进入快一点（duration 的 90%），进入时 --run 换成整段 duration */
  --run: calc(var(--dur) * 0.9);
  --bar-delay: 0s;
  --shadow: var(--shadow-rest);

  position: relative;
  display: block;
  width: min(320px, 100%);
  height: 190px;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: none;
  color: inherit;
  font: inherit;
  text-align: inherit;
  cursor: pointer;
  overflow: hidden;
}
.fx-lift.is-active {
  --up: calc(var(--lift) * -1);
  --bar-y: 0%;
  --bar-o: 1;
  --note-y: 0px;
  --note-o: 1;
  --run: var(--dur);
  /* 说明条比卡片晚补入四分之一时长，让"先抬起、再补信息"有先后 */
  --bar-delay: calc(var(--dur) * 0.25);
  --shadow: var(--shadow-raised);
}
.fx-lift__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  height: 100%;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  /* 卡片面比页面底略深一点（ink 混入 surface），深色主题下卡片才不会和背景同色消失 */
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
  box-shadow: var(--shadow);
  color: var(--fx-ink, #16181d);
  transform: translateY(var(--up));
  transition:
    transform var(--run) cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow var(--run) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-lift__reveal {
  position: absolute;
  inset: auto 0 0 0;
  height: var(--reveal);
  background: color-mix(in srgb, var(--fx-ink, #16181d) 7%, var(--fx-surface, #fff));
  border-top: 1px solid var(--fx-line, #d9dce1);
  transform: translateY(var(--bar-y));
  opacity: var(--bar-o);
  transition:
    transform var(--run) cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--run) cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--bar-delay);
}
/* 强调色只出现在说明条左侧的短标记上 */
.fx-lift__reveal::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 55%;
  background: var(--fx-accent, #e5482d);
}
.fx-lift__note {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  padding: 10px 14px 10px 16px;
  font-size: 13px;
  line-height: 1.5;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  transform: translateY(var(--note-y));
  opacity: var(--note-o);
  transition:
    transform var(--run) cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--run) cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--bar-delay);
}
.fx-lift:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  .fx-lift__body {
    transform: none;
    box-shadow: var(--shadow-rest);
    transition: none;
  }
  .fx-lift__reveal {
    transform: none;
    transition: opacity 120ms linear;
    transition-delay: 0s;
  }
  .fx-lift__note {
    transform: none;
    transition: opacity 120ms linear;
    transition-delay: 0s;
  }
}
</style>
`;export{e as default};