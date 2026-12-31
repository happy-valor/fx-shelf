var e=`<script setup lang="ts">
import ShineButton from './ShineButton.vue'
<\/script>

<template>
  <div class="fx-shine-demo">
    <div class="fx-shine-demo__panel">
      <p class="fx-shine-demo__note">3 个文件已就绪，等待上传</p>
      <div class="fx-shine-demo__row">
        <ShineButton data-fx-target>继续</ShineButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-shine-demo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  /* 按钮字号走继承，主角放大到卡片里一眼能看清 */
  font-size: 22px;
}
.fx-shine-demo__panel {
  width: min(300px, 100%);
  padding: 20px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
}
.fx-shine-demo__note {
  margin: 0 0 16px;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.fx-shine-demo__row {
  display: flex;
  justify-content: flex-end;
}
</style>
`;export{e as default};