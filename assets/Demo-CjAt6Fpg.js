var e=`<script setup lang="ts">
import StickyStack from './StickyStack.vue'
<\/script>

<template>
  <div class="demo" data-fx-target tabindex="0" aria-label="设置向导，向下滚动依次吸顶堆叠">
    <StickyStack>
      <div class="demo__card">
        <div class="demo__body">
          <p class="demo__step">第 1 步</p>
          <h3 class="demo__title">账户信息</h3>
          <p class="demo__desc">设置登录用的邮箱，审核结果会发到这里</p>
        </div>
      </div>
      <div class="demo__card">
        <div class="demo__body">
          <p class="demo__step">第 2 步</p>
          <h3 class="demo__title">安全设置</h3>
          <p class="demo__desc">开启两步验证，异地登录时需要短信确认</p>
        </div>
      </div>
      <div class="demo__card">
        <div class="demo__body">
          <p class="demo__step">第 3 步</p>
          <h3 class="demo__title">通知偏好</h3>
          <p class="demo__desc">选择接收进度提醒的方式和时间段</p>
        </div>
      </div>
    </StickyStack>
  </div>
</template>

<style scoped>
/* 固定高度的滚动容器：吸顶和堆叠都相对它发生，不与页面滚动冲突 */
.demo {
  width: min(336px, 100%);
  height: 268px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px 10px;
  box-sizing: border-box;
  border-radius: 12px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
  scrollbar-width: none;
}
.demo::-webkit-scrollbar {
  display: none;
}
.demo__card {
  min-height: 212px;
  padding: 14px 16px;
  box-sizing: border-box;
  display: flex;
}
/* 卡片比视口高，文字若顶对齐会在下半部留大片空白，改为整卡垂直居中 */
.demo__body {
  margin: auto 0;
}
.demo__step {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.demo__title {
  margin: 6px 0 0;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
}
.demo__desc {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};