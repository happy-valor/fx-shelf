var e=`<script setup lang="ts">
import { ref } from 'vue'
import ChecklistStrike from './ChecklistStrike.vue'

const done = ref(false)
<\/script>

<template>
  <div class="demo">
    <div class="demo__row">
      <ChecklistStrike v-model="done" data-fx-target label="买牛奶" />
    </div>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
}
.demo__row {
  width: min(320px, 100%);
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.06);
}
</style>
`;export{e as default};