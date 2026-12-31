var e=`<script setup lang="ts">
import { ref } from 'vue'
import GlassSidebarExpand from './GlassSidebarExpand.vue'

const open = ref(false)
<\/script>

<template>
  <div class="demo">
    <main class="demo__main">
      <h1 class="demo__title">账户设置</h1>
      <div class="demo__rows" aria-hidden="true">
        <i style="--w: 78%" /><i style="--w: 54%" /><i style="--w: 68%" /><i style="--w: 42%" />
      </div>
    </main>
    <GlassSidebarExpand v-model="open" data-fx-target class="demo__nav" />
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(320px, 100%);
  height: 280px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
}
.demo__main {
  height: 100%;
  padding: 22px 20px 0 84px;
  /* 斜纹铺满内容区，玻璃展开时能被 backdrop-filter 糊掉，效果才看得见 */
  background-image: repeating-linear-gradient(
    135deg,
    color-mix(in srgb, var(--fx-ink, #16181d) 5%, transparent) 0 2px,
    transparent 2px 14px
  );
}
.demo__title {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  color: var(--fx-ink, #16181d);
}
.demo__rows {
  margin-top: 18px;
  display: grid;
  gap: 12px;
}
.demo__rows i {
  display: block;
  height: 10px;
  width: var(--w, 60%);
  border-radius: 5px;
  background: color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent);
}
</style>
`;export{e as default};