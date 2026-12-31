var e=`<script setup lang="ts">
import { ref } from 'vue'
import InlineEdit from './InlineEdit.vue'

const nickname = ref('林知远')
<\/script>

<template>
  <div class="demo">
    <InlineEdit
      v-model="nickname"
      data-fx-target
      class="nick"
      placeholder="点击编辑"
      :min-width="160"
    />
    <p class="hint">点击昵称可修改</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 12px;
  max-width: 100%;
}
.nick {
  font-size: 34px;
  font-weight: 600;
}
.hint {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
</style>
`;export{e as default};