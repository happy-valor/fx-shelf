var e=`<script setup lang="ts">
import DragSelectList from './DragSelectList.vue'

const mails = [
  { id: 'm1', subject: '产品周报已更新', time: '09:05' },
  { id: 'm2', subject: '服务器告警：磁盘 82%', time: '09:41' },
  { id: 'm3', subject: '设计评审改到周四', time: '10:16' },
  { id: 'm4', subject: '报销单已提交，待审批', time: '11:02' },
  { id: 'm5', subject: '本月排班表已确认', time: '13:28' },
  { id: 'm6', subject: '门禁卡到期前需续期', time: '15:47' },
]
<\/script>

<template>
  <DragSelectList :items="mails" data-fx-target />
</template>
`;export{e as default};