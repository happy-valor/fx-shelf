var e=`<script setup lang="ts">
import { ref } from 'vue'
import OvershootBadge from './OvershootBadge.vue'

const count = ref(3)
<\/script>

<template>
  <div class="demo">
    <button type="button" data-fx-target class="cart" @click="count++">
      <svg class="cart__icon" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 4h2l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.3L21 8H6" />
        <circle cx="9.5" cy="20" r="1.4" />
        <circle cx="17.5" cy="20" r="1.4" />
      </svg>
      <span>购物车</span>
      <OvershootBadge class="cart__badge" :value="count" />
    </button>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
.cart {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 18px 34px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 24px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease;
}
.cart:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
}
.cart:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.cart__badge {
  position: absolute;
  top: -12px;
  right: -12px;
  font-size: 16px;
}
</style>
`;export{e as default};