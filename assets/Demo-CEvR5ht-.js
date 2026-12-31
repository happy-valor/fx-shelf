var e=`<script setup lang="ts">
import TiltCard from './TiltCard.vue'
<\/script>

<template>
  <div class="demo">
    <TiltCard data-fx-target>
      <template #title>实时同步</template>
      跨设备保存状态，切换终端后接着上次的进度继续。
    </TiltCard>
  </div>
</template>

<style scoped>
.demo {
  width: min(280px, 100%);
}
</style>
`;export{e as default};