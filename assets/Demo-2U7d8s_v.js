var e=`<script setup lang="ts">
import FilmGrain from './FilmGrain.vue'
<\/script>

<template>
  <div class="demo">
    <div class="login" data-fx-target>
      <h1 class="login__title">登录</h1>
      <p class="login__hint">输入邮箱继续</p>
      <FilmGrain :intensity="0.16" />
    </div>
  </div>
</template>

<style scoped>
.demo {
  width: min(560px, 100%);
  display: grid;
  place-items: center;
}
.login {
  position: relative;
  width: min(320px, 100%);
  height: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 12px 28px rgb(0 0 0 / 0.08);
}
.login__title {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  color: var(--fx-ink, #16181d);
}
.login__hint {
  margin: 0;
  font-size: 14px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};