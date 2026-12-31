var e=`<script setup lang="ts">
import MeshGradientBackground from './MeshGradientBackground.vue'
<\/script>

<template>
  <div class="demo">
    <MeshGradientBackground data-fx-target :speed="3" :softness="12" :contrast="0.7" />
    <form class="login" @submit.prevent>
      <h1 class="login__title">登录</h1>
      <label class="login__field">
        <input type="text" autocomplete="username" placeholder="工号或手机号" />
      </label>
      <button type="submit">继续</button>
    </form>
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(560px, 100%);
  height: 300px;
  overflow: hidden;
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
}
.login {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 12px;
  width: min(260px, 100%);
  margin: 0;
  padding: 96px 0 0;
}
.login__title {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
}
.login__field input {
  width: 220px;
  max-width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 8px;
  background: color-mix(in srgb, var(--fx-surface, #fff) 78%, transparent);
}
.login button {
  width: 220px;
  max-width: 100%;
  padding: 9px 0;
  border: 0;
  border-radius: 8px;
  background: var(--fx-ink, #16181d);
  color: var(--fx-surface, #fff);
  cursor: pointer;
}
.login button:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
</style>
`;export{e as default};