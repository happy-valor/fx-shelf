var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import HoverRevealRow from './HoverRevealRow.vue'

const stageEl = ref<HTMLElement>()
let timer = 0

function edit() {}
function remove() {}

// 台子里的卡片、触屏上都摸不到这一行，悬停效果就完全看不见；
// 循环把焦点挪进挪出这一行（走的是键盘那条路径），让滑出能被看到。
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  let opened = false
  const tick = () => {
    const row = stageEl.value?.querySelector<HTMLElement>('[tabindex]')
    if (row) opened ? row.blur() : row.focus()
    // 展开后停留 1500ms、收回只停 500ms：卡片截图多半落在展开段里
    timer = window.setTimeout(tick, opened ? 500 : 1500)
    opened = !opened
  }
  timer = window.setTimeout(tick, 100)
})
onBeforeUnmount(() => window.clearTimeout(timer))
<\/script>

<template>
  <div ref="stageEl" class="demo">
    <HoverRevealRow class="task" data-fx-target>
      <span class="task__name">整理季度报表</span>
      <template #actions>
        <button type="button" @click.stop="edit">编辑</button>
        <button type="button" @click.stop="remove">删除</button>
      </template>
    </HoverRevealRow>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  width: 100%;
  max-width: 100%;
}
.task {
  /* 贴合内容宽度：380×320 卡片里右侧空白只剩预留操作槽本身 */
  width: min(272px, 100%);
}
.task__name {
  font-size: 16px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
</style>
`;export{e as default};