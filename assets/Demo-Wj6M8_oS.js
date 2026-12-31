var e=`<script setup lang="ts">
import SideDrawer from './SideDrawer.vue'
<\/script>

<template>
  <div class="demo">
    <SideDrawer data-fx-target>
      <template #content>
        <p class="title">项目说明</p>
        <p class="text">
          本手册介绍部署流程与常见配置项：先在测试环境验证迁移脚本，再按版本号灰度发布，异常时回滚即可。
        </p>
      </template>
      <template #drawer>
        <ul class="toc">
          <li>安装与配置</li>
          <li>接口参考</li>
          <li>常见问题</li>
        </ul>
      </template>
    </SideDrawer>
  </div>
</template>

<style scoped>
.demo {
  width: 100%;
  /* 展示卡片只有 300px 高，抽屉在这个容器内部滑出，不铺到整页 */
  height: min(300px, 100%);
}
.title {
  margin: 4px 0 12px;
  /* 主角是抽屉本身，标题压小，不抢视觉重心 */
  font-size: 18px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
}
.text {
  margin: 0;
  max-width: 30em;
  font-size: 13px;
  line-height: 1.8;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.toc {
  margin: 0;
  padding: 0;
  list-style: none;
}
.toc li {
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 15px;
  color: var(--fx-ink, #16181d);
}
.toc li + li {
  margin-top: 4px;
}
</style>
`;export{e as default};