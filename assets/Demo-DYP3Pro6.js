var e=`<script setup lang="ts">
import CursorGradient from './CursorGradient.vue'
<\/script>

<template>
  <div class="demo">
    <CursorGradient data-fx-target>
      <div class="demo__text">
        <h1>开始工作区</h1>
        <p>移动鼠标</p>
      </div>
    </CursorGradient>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(560px, 100%);
  height: 300px;
}
.demo__text {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 10px;
  height: 100%;
  text-align: center;
  color: var(--fx-ink, #16181d);
}
.demo__text h1 {
  margin: 0;
  font-size: 34px;
  font-weight: 700;
}
.demo__text p {
  margin: 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};