var e=`<script setup lang="ts">
import TagInput from './TagInput.vue'

const seedTags = ['前端', 'Vue', '动效']
<\/script>

<template>
  <!-- 输入框里预填的是作者打了还没点添加的半截标签 -->
  <TagInput data-fx-target :max-tags="6" :initial-tags="seedTags" initial-draft="城市漫步" />
</template>
`;export{e as default};