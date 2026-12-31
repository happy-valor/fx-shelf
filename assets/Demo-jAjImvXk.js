var e=`<script setup lang="ts">
import RadialHamburgerMenu from './RadialHamburgerMenu.vue'
<\/script>

<template>
  <div class="demo">
    <RadialHamburgerMenu data-fx-target :items="['首页', '搜索', '消息', '设置']">
      <template #brand>社区公告</template>
      <p class="demo__line">12 月活动安排已发布，点击列表查看。</p>
    </RadialHamburgerMenu>
  </div>
</template>

<style scoped>
.demo {
  width: min(560px, 100%);
  height: 290px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  overflow: hidden;
}
.demo__line {
  margin: 16px 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-size: 14px;
}
</style>
`;export{e as default};