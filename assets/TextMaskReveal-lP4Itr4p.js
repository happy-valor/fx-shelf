var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 要逐行揭示的文字，数组每项是一行。 */
    lines?: string[]
    /** 每行从遮罩下升到到位的毫秒数。 */
    duration?: number
    /** 相邻两行开始动画的间隔毫秒数。 */
    stagger?: number
    /** 全部行揭示后停留多久再退场或结束。 */
    hold?: number
    /** 是否循环演示；关闭后只播放一次并停在最终状态。 */
    loop?: boolean
  }>(),
  {
    lines: () => ['正在同步', '3 个文件', '已保存'],
    duration: 650,
    stagger: 90,
    hold: 1200,
    loop: true,
  },
)

const shown = ref(false)
// 退场时要换成缓入曲线并按倒序错开，用这个标记同时驱动样式和延迟
const leaving = ref(false)
let timer = 0

const dur = computed(() => Math.max(0, props.duration))
const stag = computed(() => Math.max(0, props.stagger))
const holdMs = computed(() => Math.max(0, props.hold))
// 第一行起走到最后一行到位的总时间
const span = computed(() => dur.value + Math.max(0, props.lines.length - 1) * stag.value)

function delay(i: number) {
  return (leaving.value ? props.lines.length - 1 - i : i) * stag.value
}

function playIn() {
  leaving.value = false
  shown.value = true
  timer = window.setTimeout(() => {
    if (!props.loop) return
    leaving.value = true
    shown.value = false
    // 全部退场后固定再等 240ms 重新揭示
    timer = window.setTimeout(playIn, span.value + 240)
  }, span.value + holdMs.value)
}

onMounted(() => {
  if (!props.lines.length) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    shown.value = true
    return
  }
  // 让初始的 110% 偏移先画出一帧，transition 才有起点
  timer = window.setTimeout(playIn, 80)
})

onBeforeUnmount(() => window.clearTimeout(timer))
<\/script>

<template>
  <div class="fx-tmr" :class="{ 'fx-tmr--leaving': leaving }">
    <div v-for="(line, i) in lines" :key="i" class="fx-tmr__row">
      <span class="fx-tmr__win">
        <span
          class="fx-tmr__text"
          :style="{
            transform: \`translateY(\${shown ? 0 : 110}%)\`,
            transitionDuration: \`\${dur}ms\`,
            transitionDelay: \`\${delay(i)}ms\`,
          }"
        >{{ line }}</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.fx-tmr {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  color: var(--fx-ink, #16181d);
  line-height: 1.35;
}
.fx-tmr__row {
  position: relative;
}
.fx-tmr__win {
  display: block;
  overflow: hidden;
  background: var(--fx-surface, #fff);
}
.fx-tmr__text {
  display: block;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-tmr--leaving .fx-tmr__text {
  transition-timing-function: cubic-bezier(0.55, 0, 0.55, 1);
}
/* 遮罩窗口下缘的基准线，显示边界 */
.fx-tmr__row::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--fx-line, #d9dce1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-tmr__text {
    transition: none;
  }
}
</style>
`;export{e as default};