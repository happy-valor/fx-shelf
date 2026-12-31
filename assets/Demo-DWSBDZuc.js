var e=`<script setup lang="ts">
import { ref } from 'vue'
import NumberRoll from './NumberRoll.vue'

const steps = [1284, 9730, 10452, 386]
const index = ref(0)
<\/script>

<template>
  <div class="demo">
    <NumberRoll :value="steps[index]!" class="num" />
    <button type="button" data-fx-target @click="index = (index + 1) % steps.length">换一个数</button>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 18px;
}
.num {
  font-size: 56px;
  font-weight: 700;
}
button {
  padding: 8px 16px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
}
</style>
`;export{e as default};