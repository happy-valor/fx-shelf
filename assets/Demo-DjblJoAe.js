var e=`<script setup lang="ts">
import CommandPalette from './CommandPalette.vue'

const commands = [
  { id: 'new', label: '新建文档', keywords: 'new create' },
  { id: 'recent', label: '打开最近', keywords: 'recent' },
  { id: 'theme', label: '切换主题', keywords: 'theme dark' },
  { id: 'find', label: '查找替换', keywords: 'find replace' },
]
<\/script>

<template>
  <div class="demo">
    <div class="demo__nav">
      <span class="demo__brand">工作台文档</span>
      <CommandPalette data-fx-target :items="commands" />
    </div>
    <!-- 装饰性正文色块：填满卡片下半部，也交代面板背后被压暗的是界面内容 -->
    <div class="demo__doc" aria-hidden="true">
      <i class="demo__doc-title"></i>
      <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
    </div>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  box-sizing: border-box;
  width: min(340px, 100%);
  /* 面板从按钮下方 8px 展开约 200px，容器留足高度让它不出界 */
  height: min(290px, 100%);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  padding: 14px 16px;
}
.demo__nav {
  display: flex;
  align-items: center;
  gap: 14px;
}
.demo__brand {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
/* 入口按搜索框的体量放大，撑满导航右侧 */
/* 定位让给外层卡片，遮罩才盖得住整张卡，而不是只盖住按钮那一条 */
.demo :deep(.fx-cp) { position: static; flex: none; width: 190px; height: auto; }
.demo :deep(.fx-cp__overlay) { border-radius: 11px; }
.demo :deep(.fx-cp__entry) { width: 100%; justify-content: flex-start; }
.demo__doc {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 18px;
}
.demo__doc i {
  display: block;
  height: 10px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 10%, transparent);
}
.demo__doc i:nth-child(2) { width: 100%; }
.demo__doc i:nth-child(3) { width: 92%; }
.demo__doc i:nth-child(4) { width: 64%; }
.demo__doc i:nth-child(5) { width: 100%; }
.demo__doc i:nth-child(6) { width: 88%; }
.demo__doc i:nth-child(7) { width: 95%; }
.demo__doc i:nth-child(8) { width: 46%; }
.demo__doc-title {
  width: 52%;
  height: 16px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent);
}
</style>
`;export{e as default};