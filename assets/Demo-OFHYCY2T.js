var e=`<script setup lang="ts">
import FabMorphLabel from './FabMorphLabel.vue'
<\/script>

<template>
  <div class="demo">
    <!-- 悬浮按钮锚在右下角，展开时只向左长，不会顶出面板 -->
    <div class="todo">
      <div class="todo__item is-done">
        <span class="todo__box" aria-hidden="true"></span>
        <span class="todo__text">交水电费</span>
      </div>
      <div class="todo__item">
        <span class="todo__box" aria-hidden="true"></span>
        <span class="todo__text">订周五的高铁票</span>
      </div>
      <div class="todo__item">
        <span class="todo__box" aria-hidden="true"></span>
        <span class="todo__text">给阳台绿植浇水</span>
      </div>
    </div>
    <FabMorphLabel data-fx-target class="fab" />
  </div>
</template>

<style scoped>
.demo {
  position: relative;
  width: min(320px, 100%);
  height: 260px;
}
.todo {
  height: 100%;
  padding: 18px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 10px 28px color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent);
  display: grid;
  align-content: start;
  gap: 14px;
}
.todo__item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.todo__box {
  flex: none;
  width: 18px;
  height: 18px;
  border: 2px solid color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent);
  border-radius: 5px;
}
.todo__text {
  color: var(--fx-ink, #16181d);
  font-size: 15px;
}
.todo__item.is-done .todo__box {
  position: relative;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent);
  border-color: transparent;
}
.todo__item.is-done .todo__box::after {
  content: '';
  position: absolute;
  left: 4px;
  top: 1px;
  width: 6px;
  height: 10px;
  border: solid var(--fx-surface, #fff);
  border-width: 0 2px 2px 0;
  transform: rotate(42deg);
}
.todo__item.is-done .todo__text {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent);
  text-decoration: line-through;
}
.fab {
  position: absolute;
  right: 16px;
  bottom: 16px;
}
</style>
`;export{e as default};