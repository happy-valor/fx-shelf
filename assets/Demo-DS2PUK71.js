var e=`<script setup lang="ts">
import { ref } from 'vue'
import BottomSheet from './BottomSheet.vue'

const sheet = ref<InstanceType<typeof BottomSheet>>()
<\/script>

<template>
  <div class="demo">
    <button type="button" data-fx-target @click="sheet?.open()">查看配送状态</button>
    <div class="sheet">
      <BottomSheet ref="sheet">
        <p class="title">配送状态</p>
        <p class="status">骑手已接单</p>
      </BottomSheet>
    </div>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  /* 展示卡片只有 300px 高，抽屉在这个容器内部滑出，不铺到整页 */
  height: min(300px, 100%);
}
button {
  padding: 14px 28px;
  border: 0;
  border-radius: 999px;
  background: var(--fx-ink, #16181d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
button:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.sheet {
  position: absolute;
  inset: 0;
  /* 容器铺满整块，不能让它在抽屉关闭时挡住按钮 */
  pointer-events: none;
}
.title {
  margin: 8px 0 4px;
  font-size: 13px;
  font-weight: 600;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
}
.status {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};