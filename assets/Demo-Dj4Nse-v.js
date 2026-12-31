var e=`<script setup lang="ts">
import ExpandCard from './ExpandCard.vue'
<\/script>

<template>
  <div class="demo">
    <ExpandCard data-fx-target class="help">
      <template #summary>
        <h3 class="title">退款政策</h3>
        <p class="sub">7 天内可退</p>
      </template>
      <p class="body">未拆封可全额退款，运费由买家承担。</p>
    </ExpandCard>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  width: 100%;
}
.help {
  width: min(320px, 100%);
}
.title {
  margin: 0 0 6px;
  font-size: 17px;
  font-weight: 600;
}
.sub {
  margin: 0;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.body {
  margin: 0;
}
</style>
`;export{e as default};