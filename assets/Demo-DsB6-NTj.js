var e=`<script setup lang="ts">
import HoverLiftCard from './HoverLiftCard.vue'
<\/script>

<template>
  <HoverLiftCard data-fx-target>
    <strong class="title">季度报告</strong>
    <span class="state">已提交</span>
    <template #note>包含 3 个附件，最后更新 10:24</template>
  </HoverLiftCard>
</template>

<style scoped>
.title {
  font-size: 18px;
  font-weight: 600;
}
.state {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};