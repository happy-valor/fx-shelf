var e=`<script setup lang="ts">
import AvatarGroup from './AvatarGroup.vue'
<\/script>

<template>
  <div class="demo">
    <AvatarGroup data-fx-target :size="64" :lift="12" :spread="18" />
    <p class="tip">3 人正在讨论</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
}
.tip {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};