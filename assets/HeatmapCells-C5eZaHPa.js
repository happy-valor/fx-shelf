var e=`<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 每格数值，按行优先排列，范围建议 0 到 100 */
    values?: number[]
    /** 显示周数，决定方格列数 */
    weeks?: number
    /** 方格边长，单位 px */
    cellSize?: number
    /** 方格间距，单位 px */
    gap?: number
    /** 悬停时方格放大倍数 */
    hoverScale?: number
  }>(),
  { values: () => [], weeks: 5, cellSize: 14, gap: 4, hoverScale: 1.35 },
)

// 超过 12 列会横向过宽，按 12 封顶；缺的格子取 0，多余的值自然忽略
const cols = computed(() => Math.max(1, Math.min(Math.round(props.weeks), 12)))

const cells = computed(() => {
  const list: { v: number; row: number; col: number }[] = []
  for (let i = 0; i < cols.value * 7; i++) {
    const v = Math.min(Math.max(props.values[i] ?? 0, 0), 100)
    list.push({ v, row: Math.floor(i / cols.value), col: i % cols.value })
  }
  return list
})

// 放大、上移会探出格子，四周留出同样的余量，避免被外层裁切
const pad = computed(() => Math.ceil((props.cellSize * (props.hoverScale - 1)) / 2) + 4)
<\/script>

<template>
  <div class="fx-heat" :style="{ padding: \`\${pad}px\` }" role="img" :aria-label="\`热力格，共 \${cells.length} 格\`">
    <div
      class="fx-heat__grid"
      :style="{
        '--fx-hs': String(hoverScale),
        gridTemplateColumns: \`repeat(\${cols}, \${cellSize}px)\`,
        gridAutoRows: \`\${cellSize}px\`,
        gap: \`\${gap}px\`,
      }"
    >
      <span
        v-for="(c, i) in cells"
        :key="i"
        class="fx-heat__cell"
        :class="{ 'fx-heat__cell--below': c.row === 0 }"
        aria-hidden="true"
        :style="{
          backgroundColor: \`color-mix(in oklab, var(--fx-accent, #e5482d) \${c.v}%, var(--fx-surface, #fff))\`,
          // 行列序号相加才是一条从左上到右下的斜线，单按索引排会按行成块入场
          animationDelay: \`\${(c.row + c.col) * 18}ms\`,
        }"
      >
        <span class="fx-heat__label">{{ c.v }}</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.fx-heat {
  display: inline-block;
}
.fx-heat__grid {
  display: grid;
}
.fx-heat__cell {
  position: relative;
  box-sizing: border-box;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 3px;
  animation: fx-heat-in 180ms ease-out backwards;
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 240ms ease-out;
}
@keyframes fx-heat-in {
  from {
    opacity: 0;
    transform: scale(0.82);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.fx-heat__label {
  position: absolute;
  left: 50%;
  bottom: calc(100% + 8px);
  padding: 2px 6px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 5px;
  /* 底色调深后再掺一点透明，压在方格上方仍分得清前后 */
  background-color: color-mix(
    in srgb,
    color-mix(in srgb, var(--fx-surface, #fff) 84%, var(--fx-ink, #16181d)) 90%,
    transparent
  );
  color: var(--fx-ink, #16181d);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transform: translate(-50%, 6px) scale(0.92);
  /* 离开时 100ms 收回去，比进入短一点 */
  transition:
    opacity 100ms ease-out,
    transform 100ms ease-out;
}
/* 第一行往上浮标签会超出容器，改放到格子下方 */
.fx-heat__cell--below .fx-heat__label {
  bottom: auto;
  top: calc(100% + 8px);
}
/* 触屏没有悬停，保持静态热力格 */
@media (hover: hover) {
  .fx-heat__cell:hover {
    z-index: 2;
    box-shadow: 0 3px 10px color-mix(in srgb, var(--fx-ink, #16181d) 32%, transparent);
    transform: translateY(-2px) scale(var(--fx-hs, 1.35));
  }
  .fx-heat__cell:hover .fx-heat__label {
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
    transition-duration: 120ms;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-heat__cell {
    animation: none;
    transition-property: background-color;
  }
  .fx-heat__label {
    transition: none;
  }
}
</style>
`;export{e as default};