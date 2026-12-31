var e=`<script setup lang="ts">
import OptimisticLikeButton from './OptimisticLikeButton.vue'
<\/script>

<template>
  <div class="demo">
    <p class="demo__note">这条笔记把乐观更新讲得很清楚，看完就顺手点个赞。</p>
    <OptimisticLikeButton data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 16px;
  max-width: 100%;
}
.demo__note {
  margin: 0;
  max-width: 26em;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  font-size: 14px;
  line-height: 1.6;
  text-align: center;
}
</style>
`;export{e as default};