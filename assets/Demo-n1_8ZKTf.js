var e=`<script setup lang="ts">
import NotificationStack from './NotificationStack.vue'

const notices = [
  { title: '部署完成', summary: 'v2.4 已发布到生产环境，14 项检查全部通过' },
  { title: '评论回复', summary: '“导出按钮在手机上也想看到”已被负责人回复' },
  { title: '账单提醒', summary: '本月对象存储用量 86%，即将进入阶梯计价', read: true },
]
<\/script>

<template>
  <div class="demo">
    <NotificationStack :items="notices" data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  width: min(320px, 100%);
}
</style>
`;export{e as default};