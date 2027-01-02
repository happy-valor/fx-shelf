var e=`<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 通知列表：title 标题、summary 摘要、read 是否已读 */
    items: { title: string; summary?: string; read?: boolean }[]
    /** 最多显示的通知条数，超出部分折叠为 +N 条 */
    maxCount?: number
    /** 堆叠时相邻卡片错开的像素 */
    stackOffset?: number
    /** 展开后相邻卡片顶边距离，需大于卡片高度 */
    expandedOffset?: number
    /** 卡片移动和容器高度变化时长（ms） */
    duration?: number
    /** 卡片依次展开或收起的延迟（ms） */
    stagger?: number
  }>(),
  { maxCount: 4, stackOffset: 14, expandedOffset: 76, duration: 320, stagger: 40 },
)

const CARD_H = 64

// 展开间距小于卡片高度会互相压住，兜底成卡片高 + 4px
const expanded = computed(() => Math.max(props.expandedOffset, CARD_H + 4))
const shown = computed(() => props.items.slice(0, Math.max(0, Math.floor(props.maxCount))))
const extra = computed(() => Math.max(0, props.items.length - shown.value.length))
// +N 小条连同 8px 间隙算进容器高度，不然会压住最后一张卡片
const stripH = computed(() => (extra.value ? 32 : 0))

function heightAt(offset: number) {
  const n = shown.value.length
  return n ? CARD_H + (n - 1) * offset + stripH.value : 0
}

const rootStyle = computed(() => ({
  '--dur': \`\${props.duration}ms\`,
  '--h0': \`\${heightAt(props.stackOffset)}px\`,
  '--h1': \`\${heightAt(expanded.value)}px\`,
}))

// 位移和延迟都用自定义属性下发，悬停状态由 CSS :hover 切换，
// 中途来回时 transition 会从当前 transform 继续，不用 JS 记状态
function cardStyle(i: number) {
  const n = shown.value.length
  return {
    zIndex: String(n - i),
    '--y0': \`\${i * props.stackOffset}px\`,
    '--y1': \`\${i * expanded.value}px\`,
    '--d-in': \`\${i * props.stagger}ms\`,
    '--d-out': \`\${(n - 1 - i) * props.stagger}ms\`,
  }
}
<\/script>

<template>
  <div v-if="shown.length" class="fx-ns" :style="rootStyle" role="list">
    <div
      v-for="(it, i) in shown"
      :key="i"
      class="fx-ns__card"
      :class="{ 'is-read': it.read }"
      :style="cardStyle(i)"
      role="listitem"
    >
      <span class="fx-ns__bar" aria-hidden="true"></span>
      <strong class="fx-ns__title">{{ it.title }}</strong>
      <span v-if="it.summary" class="fx-ns__sum">{{ it.summary }}</span>
    </div>
    <div v-if="extra" class="fx-ns__more" :style="cardStyle(shown.length)">+{{ extra }} 条</div>
  </div>
</template>

<style scoped>
.fx-ns {
  position: relative;
  width: 100%;
  height: var(--h0, 0px);
  transition: height var(--dur, 320ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-ns:hover {
  height: var(--h1);
}
.fx-ns__card {
  position: absolute;
  top: 0;
  left: 0;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  width: 100%;
  height: 64px;
  padding: 0 14px 0 16px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
  transform: translateY(var(--y0, 0px));
  transition:
    transform var(--dur, 320ms) cubic-bezier(0.22, 1, 0.36, 1) var(--d-out, 0ms),
    box-shadow var(--dur, 320ms) cubic-bezier(0.22, 1, 0.36, 1);
}
/* 堆叠时最上面那张离眼睛最近，阴影重一档 */
.fx-ns__card:first-child {
  box-shadow: 0 3px 10px rgb(0 0 0 / 0.12);
}
.fx-ns:hover .fx-ns__card {
  transform: translateY(var(--y1, 0px));
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
  transition-delay: var(--d-in, 0ms);
}
.fx-ns__bar {
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: 0;
  width: 3px;
  border-radius: 0 2px 2px 0;
  transition: opacity 120ms ease-out;
  background: var(--fx-accent, #e5482d);
}
/* 堆着时只有最上面那张露出色条，底下的漏出来像脏点 */
.fx-ns:not(:hover) .fx-ns__card:not(:first-child) .fx-ns__bar {
  opacity: 0;
}
.fx-ns__card.is-read .fx-ns__bar {
  background: var(--fx-line, #d9dce1);
}
.fx-ns__title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--fx-ink, #16181d);
}
.fx-ns__sum {
  font-size: 12.5px;
  line-height: 1.3;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
}
.fx-ns__more {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 24px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, transparent);
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
  transform: translateY(var(--y0, 0px));
  transition: transform var(--dur, 320ms) cubic-bezier(0.22, 1, 0.36, 1) var(--d-out, 0ms);
}
.fx-ns:hover .fx-ns__more {
  transform: translateY(var(--y1, 0px));
  transition-delay: var(--d-in, 0ms);
}
@media (prefers-reduced-motion: reduce) {
  .fx-ns,
  .fx-ns__card,
  .fx-ns__more {
    transition-duration: 120ms !important;
    transition-delay: 0ms !important;
  }
}
</style>
`;export{e as default};