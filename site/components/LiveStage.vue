<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import { loadDemo } from '../registry'

const props = defineProps<{ slug: string; /** 不等滚到眼前，马上放出来 */ eager?: boolean }>()
const Demo = defineAsyncComponent(loadDemo(props.slug)!)

// 只让看得见的效果跑着，几百个一起放也不卡
const root = ref<HTMLElement>()
const visible = ref(props.eager)
let io: IntersectionObserver | undefined
onMounted(() => {
  if (props.eager) return // 货架一页只有 6 个，翻页时要提前备好，不能转到正面才加载
  io = new IntersectionObserver(([entry]) => (visible.value = !!entry?.isIntersecting), { rootMargin: '80px' })
  io.observe(root.value!)
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <div ref="root" class="stage">
    <component :is="Demo" v-if="visible" />
  </div>
</template>

<style scoped>
.stage {
  display: grid;
  place-items: center;
  overflow: hidden;
  contain: layout paint; /* 组件里的 fixed 浮层只铺满这个台子，不盖住整页 */
  padding: 10px 20px;
}
</style>
