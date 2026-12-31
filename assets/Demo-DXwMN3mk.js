var e=`<script setup lang="ts">
import SnapGallery from './SnapGallery.vue'

const features = [
  { title: '实时协作', desc: '多人同时编辑，互不覆盖' },
  { title: '版本历史', desc: '任意时刻回到旧版本' },
  { title: '权限管理', desc: '按成员划分读写范围' },
  { title: '评论', desc: '选中段落就地讨论' },
  { title: '导出', desc: 'PDF 与 Markdown 任选' },
]
<\/script>

<template>
  <div class="demo">
    <!-- 380×320 展示卡片里容器只有约 330px，280px 卡放大后几乎顶满、被当成裁切；收窄卡片留出两侧余量 -->
    <SnapGallery data-fx-target card-width="240px">
      <button v-for="f in features" :key="f.title" type="button" class="feat">
        <span class="feat__title">{{ f.title }}</span>
        <span class="feat__desc">{{ f.desc }}</span>
      </button>
    </SnapGallery>
  </div>
</template>

<style scoped>
.demo {
  /* 展示台是居中网格，百分号会按内容的最大宽度算，必须用视口单位封顶 */
  width: min(560px, calc(100vw - 48px));
}
.feat {
  display: grid;
  gap: 8px;
  padding: 18px 20px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.feat__title {
  font-size: 17px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
.feat__desc {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
}
.feat:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};