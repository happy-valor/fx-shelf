<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Word } from './words'

const props = defineProps<{ word: Word; on: boolean }>()
defineEmits<{ toggle: [] }>()

const chars = computed(() => [...props.word.name])
const n = ref(1117)
let timer = 0
onMounted(() => {
  if (props.word.id === 'nums') timer = window.setInterval(() => document.hidden || (n.value = 1000 + Math.floor(Math.random() * 9000)), 700)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <button type="button" class="tile" :class="[`t-${word.id}`, { on }]" :aria-pressed="on" @click="$emit('toggle')">
    <!-- 每个词用自己的样子演示自己 -->
    <span class="word"><span v-for="(c, i) in chars" :key="i" :style="{ '--i': i }">{{ c }}</span><i v-if="word.id === 'optical'" class="tri" aria-hidden="true"></i></span>
    <i v-if="word.id === 'easing'" class="dot" aria-hidden="true"></i>
    <span v-if="word.id === 'nums'" class="count" aria-hidden="true">{{ n }}<em>次</em></span>
    <span class="line">
      <span class="say">{{ word.say }}</span>
      <span class="value">{{ word.value }}</span>
    </span>
  </button>
</template>

<style scoped>
.tile {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  min-height: 132px;
  padding: 18px 18px 14px;
  overflow: hidden;
  border: 0;
  border-radius: 22px;
  background: var(--fill);
  color: var(--fx-ink);
  text-align: left;
  cursor: pointer;
  transition: background 0.4s var(--ease-out), color 0.3s, transform 0.6s var(--ease-spring);
}
.tile:hover { background: var(--fill-2); }
.tile:active { transform: scale(0.96); }
.tile.on { background: var(--fx-ink); color: var(--page); }
.tile.on:hover { background: color-mix(in srgb, var(--fx-ink) 90%, var(--page)); }
.word {
  display: flex;
  align-items: center;
  min-height: 42px;
  font-size: clamp(22px, 2vw, 28px);
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
}
.word > span {
  display: inline-block;
  transition: all 0.7s var(--ease-out);
}
/* 先是抱怨，点亮后翻成答案 */
.line {
  position: relative;
  display: grid;
  height: 20px;
  overflow: hidden;
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
}
.say,
.value {
  grid-area: 1 / 1;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: transform 0.55s var(--ease-out);
}
.say { opacity: 0.72; }
.value { transform: translateY(110%); font-weight: 600; }
.on .say { transform: translateY(-110%); }
.on .value { transform: none; }

/* 负空间：挤成一团 → 拉开 */
.t-space .word > span { margin-right: -0.14em; }
.t-space.on .word > span { margin-right: 0.62em; }
/* 字阶比：一样大 → 小中大 */
.t-scale .word { align-items: baseline; }
.t-scale.on .word > span { font-size: calc(0.62em + var(--i) * 0.5em); line-height: 1; }
/* 用块不用框：每个字套个框 → 一个整块 */
.t-block .word > span { padding: 1px 2px; border: 1.5px solid currentColor; font-size: 0.72em; }
.t-block.on .word > span { padding: 4px 3px; border-color: transparent; background: color-mix(in srgb, var(--page) 16%, transparent); }
.t-block.on .word > span:first-child { border-radius: 8px 0 0 8px; padding-left: 8px; }
.t-block.on .word > span:last-child { border-radius: 0 8px 8px 0; padding-right: 8px; }
/* 文字截断：冲出边界 → 收成省略号 */
.t-truncate .word { letter-spacing: 0.34em; }
.t-truncate.on .word { letter-spacing: 0; }
.t-truncate.on .word > span:last-child { width: 1.1em; overflow: hidden; color: transparent; position: relative; }
.t-truncate.on .word > span:last-child::after { content: '…'; position: absolute; left: 0; color: var(--page); }
/* 克制色域：五颜六色 → 一个重点 */
.t-color:not(.on) .word > span:nth-child(1) { color: #ff4f9a; }
.t-color:not(.on) .word > span:nth-child(2) { color: #ffb800; }
.t-color:not(.on) .word > span:nth-child(3) { color: #12b8a6; }
.t-color:not(.on) .word > span:nth-child(4) { color: #8b6bff; }
.t-color.on .word > span:nth-child(3) { color: var(--fx-accent); }
/* 对比度：看不清 → 清楚 */
.t-contrast .word > span { opacity: 0.24; }
.t-contrast.on .word > span { opacity: 1; }
/* 同心圆角：右下角两条弧 */
.t-corner::before,
.t-corner::after {
  content: '';
  position: absolute;
  right: 12px;
  bottom: 12px;
  width: 54px;
  height: 54px;
  border: solid currentColor;
  border-width: 0 2px 2px 0;
  border-radius: 0 0 3px;
  opacity: 0.5;
  transition: border-radius 0.7s var(--ease-out), opacity 0.4s;
}
.t-corner::after { right: 23px; bottom: 23px; width: 43px; height: 43px; border-radius: 0 0 28px; }
.t-corner.on::before { border-radius: 0 0 32px; opacity: 0.9; }
.t-corner.on::after { border-radius: 0 0 21px; opacity: 0.9; }
/* 字距：散 → 收紧 */
.t-tracking .word { font-size: clamp(30px, 2.8vw, 40px); }
.t-tracking .word > span { margin-right: 0.5em; }
.t-tracking.on .word > span { margin-right: -0.07em; }
/* 光学对齐：三角往尖头挪 */
.t-optical .tri {
  position: absolute;
  right: 16px;
  bottom: 14px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--fill-2);
}
.t-optical .tri::after {
  content: '';
  position: absolute;
  top: 13px;
  left: 11px;
  width: 17px;
  height: 18px;
  background: currentColor;
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  transition: left 0.7s var(--ease-spring);
}
.t-optical.on .tri { background: var(--fx-accent); color: #16181d; }
.t-optical.on .tri::after { left: 16px; }
.t-optical .line { padding-right: 54px; }
/* 等宽数字：宽窄不一 → 一样宽 */
.count {
  position: absolute;
  top: 60px;
  left: 18px;
  font: 700 22px/1.2 -apple-system, 'Segoe UI', sans-serif;
  font-variant-numeric: proportional-nums;
}
.count em { margin-left: 6px; font-size: 13px; font-style: normal; opacity: 0.7; }
.on .count { font-variant-numeric: tabular-nums; }
/* 状态完整：空着 → 骨架扫过 */
.t-states:not(.on) .word > span:nth-child(n + 3) { opacity: 0.14; }
.t-states.on .word {
  background: linear-gradient(90deg, var(--page) 40%, color-mix(in srgb, var(--page) 35%, transparent) 50%, var(--page) 60%) 0 / 300% 100%;
  background-clip: text;
  color: transparent;
  animation: shine 2.2s linear infinite;
}
@keyframes shine {
  from { background-position: 100% 0; }
  to { background-position: 0 0; }
}
/* 缓动曲线：匀速 → 先快后慢 */
.dot {
  position: absolute;
  top: 72px;
  right: 18px;
  left: 18px;
  height: 3px;
  border-radius: 3px;
  background: color-mix(in srgb, currentColor 20%, transparent);
}
.dot::after {
  content: '';
  position: absolute;
  top: -5px;
  left: 0;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: currentColor;
  animation: run 1.5s linear infinite alternate;
}
.on .dot::after { background: var(--fx-accent); animation: run 1.5s var(--ease-out) infinite alternate; }
@keyframes run {
  to { left: calc(100% - 13px); }
}
@media (max-width: 860px) {
  .tile { min-height: 116px; }
  .t-corner::before { width: 38px; height: 46px; }
  .t-corner::after { width: 27px; height: 35px; }
}
@media (prefers-reduced-motion: reduce) {
  .tile, .tile * { transition: none !important; animation: none !important; }
}
</style>
