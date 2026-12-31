var e=`<script setup lang="ts">
import { ref } from 'vue'
import ShakeError from './ShakeError.vue'

const form = ref<InstanceType<typeof ShakeError>>()
<\/script>

<template>
  <form
    class="demo"
    @submit.prevent="form?.submit()"
  >
    <h1 class="demo__title">邮箱登录</h1>
    <ShakeError ref="form" class="demo__field" />
    <button type="submit" class="demo__btn" data-fx-target>提交</button>
  </form>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 14px;
  width: min(300px, 100%);
}
.demo__title {
  margin: 0;
  color: var(--fx-ink, #16181d);
  font-size: 22px;
  font-weight: 700;
}
.demo__field {
  width: 100%;
}
.demo__btn {
  padding: 12px 40px;
  border: 0;
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
  color: var(--fx-surface, #fff);
  font: inherit;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
}
.demo__btn:hover {
  background: color-mix(in oklab, var(--fx-accent, #e5482d) 85%, var(--fx-ink, #16181d));
}
.demo__btn:active {
  background: color-mix(in oklab, var(--fx-accent, #e5482d) 70%, var(--fx-ink, #16181d));
}
.demo__btn:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
</style>
`;export{e as default};