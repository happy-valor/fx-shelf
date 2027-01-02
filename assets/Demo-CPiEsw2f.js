var e=`<script setup lang="ts">
import { ref } from 'vue'
import BarChartGrow from './BarChartGrow.vue'

const ranges = [
  { name: '7天', labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'], values: [12, 18, 9, 24, 16, 21, 14] },
  { name: '30天', labels: ['第1周', '第2周', '第3周', '第4周'], values: [580, 640, 710, 690] },
  { name: '90天', labels: ['7月', '8月', '9月', '10月', '11月', '12月'], values: [1500, 2100, 1800, 2400, 1900, 2300] },
]
const datasets = ranges.map((r) => r.values)
const active = ref(0)
const chart = ref<InstanceType<typeof BarChartGrow> | null>(null)

function pick(i: number) {
  active.value = i
  chart.value?.show(i)
}
<\/script>

<template>
  <div class="demo">
    <div class="demo__head">
      <strong class="demo__title">近 {{ ranges[active]!.name }}订单</strong>
      <div class="demo__tabs">
        <button
          v-for="(r, i) in ranges"
          :key="r.name"
          type="button"
          :class="{ 'is-on': i === active }"
          :data-fx-target="i === 1 ? '' : undefined"
          @click="pick(i)"
        >{{ r.name }}</button>
      </div>
    </div>
    <BarChartGrow
      ref="chart"
      class="demo__chart"
      :datasets="datasets"
      :labels="ranges[active]!.labels"
    />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  gap: 10px;
  width: min(320px, 100%);
}
.demo__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.demo__title {
  font-size: 15px;
  color: var(--fx-ink, #16181d);
}
.demo__tabs {
  display: flex;
  gap: 6px;
}
.demo__tabs button {
  padding: 5px 10px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition-property: background-color, color, border-color;
  transition-duration: 0.2s;
}
.demo__tabs button.is-on {
  background: var(--fx-accent, #e5482d);
  border-color: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
}
.demo__tabs button:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};