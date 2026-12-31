var e=`<script setup lang="ts">
import ScrollProgress from './ScrollProgress.vue'
<\/script>

<template>
  <div class="demo">
    <div class="demo__article" data-fx-target>
      <ScrollProgress class="demo__bar" />
      <p class="demo__lead">同步工具 v4.2 更新日志</p>
      <!-- 装饰插图，给文章留出真实滚动距离 -->
      <div class="demo__art" aria-hidden="true">
        <svg viewBox="0 0 260 130" width="100%" role="img">
          <rect x="18" y="14" width="120" height="102" rx="10" fill="var(--fx-surface, #fff)" stroke="var(--fx-line, #d9dce1)" stroke-width="2" />
          <rect x="34" y="32" width="76" height="7" rx="3.5" fill="var(--fx-line, #d9dce1)" />
          <rect x="34" y="50" width="88" height="7" rx="3.5" fill="var(--fx-line, #d9dce1)" />
          <rect x="34" y="68" width="60" height="7" rx="3.5" fill="var(--fx-line, #d9dce1)" />
          <rect x="34" y="90" width="46" height="9" rx="4.5" fill="color-mix(in srgb, var(--fx-accent, #e5482d) 22%, transparent)" />
          <circle cx="196" cy="64" r="34" fill="color-mix(in srgb, var(--fx-accent, #e5482d) 10%, transparent)" />
          <path d="M196 84 V48 M182 60 L196 46 L210 60" fill="none" stroke="var(--fx-accent, #e5482d)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M160 108 h72" stroke="var(--fx-line, #d9dce1)" stroke-width="3" stroke-linecap="round" />
        </svg>
      </div>
      <section>
        <h2 class="demo__h" data-chapter="安装步骤">安装步骤</h2>
        <p class="demo__body">下载对应系统的安装包，双击运行即可原地升级。</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: flex;
  justify-content: center;
  width: min(420px, 100%);
}
.demo__article {
  position: relative;
  height: 272px;
  overflow-y: auto;
  overscroll-behavior: contain;
  box-sizing: border-box;
  padding: 0 16px 24px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  scrollbar-width: none;
}
/* 进度线通到卡片左右内边距外，铺满整宽更像文章顶栏 */
.demo__bar {
  margin-inline: -16px;
}
.demo__lead {
  margin: 14px 0 4px;
  font-size: 16px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
}
.demo__art {
  margin: 14px auto 0;
  width: min(260px, 100%);
}
.demo__h {
  margin: 18px 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
.demo__body {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};