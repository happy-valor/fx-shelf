var e=`<script setup lang="ts">
import { computed } from 'vue'
import ScrollScrubChart from './ScrollScrubChart.vue'

const values = [
  3120, 2980, 3410, 3860, 3620, 2740, 2610, 3050, 3380, 3990,
  4210, 3870, 3020, 2890, 3340, 4120, 4460, 4180, 3560, 3110,
  3720, 4530, 4870, 4610, 4020, 3680, 4310, 5120, 4760, 4390,
]

// 装饰性活跃热度格：固定图案不用随机数，重排后样子不变，给折线留出滚动距离
const heat = computed(() => {
  const cells: { x: number; y: number; o: number }[] = []
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 8; c++) {
      const busy = c >= 3 && c <= 6 ? 0.4 : 0.1
      const weekend = r >= 4 ? -0.12 : 0.16
      cells.push({ x: c * 37.5, y: r * 37.5, o: Math.min(0.75, Math.max(0.05, busy + weekend + ((c * 5 + r * 3) % 4) * 0.05)) })
    }
  return cells
})
<\/script>

<template>
  <div class="demo">
    <div class="demo__panel" data-fx-target>
      <p class="demo__label">近 30 天活跃用户</p>
      <ScrollScrubChart :data="values" :stroke-width="2.5" />

      <p class="demo__label">每日活跃分布</p>
      <svg class="demo__heat" viewBox="0 0 296 225" aria-hidden="true">
        <rect
          v-for="(c, i) in heat"
          :key="i"
          :x="c.x"
          :y="c.y"
          width="32"
          height="32"
          rx="6"
          fill="var(--fx-accent, #e5482d)"
          :fill-opacity="c.o"
        />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  width: min(344px, 100%);
}
.demo__panel {
  height: 284px;
  overflow-y: auto;
  overscroll-behavior: contain;
  box-sizing: border-box;
  padding: 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.06);
  scrollbar-width: none;
}
.demo__label {
  margin: 0 0 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.demo__heat {
  display: block;
  width: 100%;
  margin-top: 14px;
}
</style>
`;export{e as default};