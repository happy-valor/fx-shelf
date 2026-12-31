var e=`<script setup lang="ts">
import ProgressSteps from './ProgressSteps.vue'

const labels = ['解析', '生成', '导出']
<\/script>

<template>
  <!-- data-fx-target 由组件自己落在当前圆点上：只有它能推进一步，打在整条上会落到连线或未来圆点 -->
  <div class="demo">
    <p class="demo__tip">正在生成报告</p>
    <ProgressSteps class="demo__steps" :step-count="3" :dot-size="26" :line-width="2">
      <template #step="{ index }">{{ labels[index] }}</template>
    </ProgressSteps>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  max-width: 100%;
}
.demo__tip {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.demo__steps {
  width: min(300px, 100%);
  margin-bottom: 22px; /* 标签悬在组件盒子外，留出它占的高度 */
}
</style>
`;export{e as default};