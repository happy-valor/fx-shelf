var e=`<script setup lang="ts">
import DownloadButton from './DownloadButton.vue'
<\/script>

<template>
  <div class="fx-dl-demo">
    <!-- 文件卡片：按钮在右上角，点击后原地完成整段下载反馈 -->
    <div class="fx-dl-demo__card">
      <div class="fx-dl-demo__head">
        <span class="fx-dl-demo__name">验收报告-2026.pdf</span>
        <DownloadButton data-fx-target />
      </div>
      <p class="fx-dl-demo__meta">4.8 MB · 更新于 12-28</p>
    </div>
  </div>
</template>

<style scoped>
.fx-dl-demo {
  display: grid;
  place-items: center;
  width: min(340px, 100%);
}
.fx-dl-demo__card {
  width: 100%;
  padding: 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 10px 28px rgb(0 0 0 / 0.08);
  color: var(--fx-ink, #16181d);
}
.fx-dl-demo__head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.fx-dl-demo__name {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}
.fx-dl-demo__meta {
  margin: 10px 0 0;
  font-size: 12px;
  color: color-mix(in oklab, var(--fx-ink, #16181d) 60%, transparent);
}
</style>
`;export{e as default};