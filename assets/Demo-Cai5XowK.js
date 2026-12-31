var e=`<script setup lang="ts">
import TreeExpandList from './TreeExpandList.vue'

const folders = [
  { name: '前端', files: ['main.ts', 'vite.config.ts'] },
  { name: '后端', files: ['api-gateway'] },
]
<\/script>

<template>
  <div class="demo">
    <!-- 文件管理器左侧目录树，data-fx-target 落在根节点行上 -->
    <TreeExpandList data-fx-target :duration="260" :stagger="40" :indent="24" :line-width="1">
      <template #label>项目资料</template>

      <TreeExpandList>
        <template #label>设计稿</template>
        <TreeExpandList>
          <template #label>首页</template>
        </TreeExpandList>
        <TreeExpandList>
          <template #label>详情页</template>
        </TreeExpandList>
      </TreeExpandList>

      <TreeExpandList v-for="dir in folders" :key="dir.name">
        <template #label>{{ dir.name }}</template>
        <TreeExpandList v-for="file in dir.files" :key="file">
          <template #label>{{ file }}</template>
        </TreeExpandList>
      </TreeExpandList>
    </TreeExpandList>
  </div>
</template>

<style scoped>
.demo {
  width: min(260px, 100%);
  padding: 10px 8px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
}
</style>
`;export{e as default};