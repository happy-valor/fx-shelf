var e=`<script setup lang="ts">
import GridPulse from './GridPulse.vue'
<\/script>

<template>
  <div class="demo">
    <GridPulse class="canvas" data-fx-target />
    <p class="hint">移动指针</p>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(480px, 100%);
  height: 300px;
}
.canvas {
  position: absolute;
  inset: 0;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
}
.hint {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  color: var(--fx-ink, #16181d);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: 0.1em;
  pointer-events: none;
}
</style>
`;export{e as default};