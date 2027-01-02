var e=`<script setup lang="ts">
import SelectDropdown from './SelectDropdown.vue'

const statuses = ['待处理', '进行中', '已完成']
<\/script>

<template>
  <div class="demo">
    <div class="task">
      <div class="task__head">
        <div class="task__title">配电房巡检工单</div>
        <div class="task__meta">报修时间 2027-01-01 09:20</div>
      </div>
      <SelectDropdown
        class="task__status"
        data-fx-target
        :options="statuses"
        value="待处理"
        placeholder="请选择状态"
      />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
  max-width: 100%;
}
.task {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  box-sizing: border-box;
  width: min(300px, 100%);
  padding: 16px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
}
.task__title {
  font-size: 16px;
  font-weight: 600;
}
.task__meta {
  margin-top: 4px;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.task__status {
  width: 150px;
}
</style>
`;export{e as default};