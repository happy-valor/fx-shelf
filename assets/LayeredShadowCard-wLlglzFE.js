var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 阴影层数（超过 5 按 5 处理），越多层次越明显，但性能开销越大 */
    layers?: number
    /** 每层阴影拉开的距离，单位 px；总拉开距离封顶为卡片高度的 1/3 */
    spread?: number
    /** 悬停时卡片抬起的高度，单位 px */
    lift?: number
    /** 悬停进入的动画时长，单位 ms；收回按 0.8 倍速 */
    duration?: number
  }>(),
  { layers: 4, spread: 10, lift: 8, duration: 280 },
)

const box = ref<HTMLDivElement>()
// 实测卡片高度，用于给阴影总拉开距离封顶，避免阴影脱离卡片
const cardH = ref(0)
let observer: ResizeObserver | undefined

const count = computed(() => Math.max(1, Math.min(5, Math.round(props.layers) || 1)))

const effSpread = computed(() => {
  if (count.value < 2 || cardH.value === 0) return Math.max(0, props.spread)
  const room = Math.max(0, cardH.value / 3 - props.lift)
  return Math.min(Math.max(0, props.spread), room / (count.value - 1))
})

function layerStyle(i: number) {
  return {
    '--ty': \`\${props.lift + i * effSpread.value}px\`,
    '--blur-on': \`\${4 + i * 2}px\`,
    '--alpha-on': \`\${Math.max(0.06, 0.18 - i * 0.03)}\`,
    '--d-on': \`\${i * 40}ms\`,
    // 收回时反向：最外面（i 最大）那层延迟 0，先收回去，避免拖尾
    '--d-off': \`\${(count.value - 1 - i) * 40}ms\`,
  }
}

onMounted(() => {
  const el = box.value
  if (!el) return
  cardH.value = el.offsetHeight
  observer = new ResizeObserver(() => {
    cardH.value = el.offsetHeight
  })
  observer.observe(el)
})

onBeforeUnmount(() => observer?.disconnect())
<\/script>

<template>
  <div
    class="fx-lsc"
    :style="{
      '--dur': \`\${duration}ms\`,
      '--dur-off': \`\${Math.round(duration * 0.8)}ms\`,
      '--lift': \`\${lift}px\`,
    }"
  >
    <div ref="box" class="fx-lsc__box">
      <span
        v-for="i in count"
        :key="i"
        class="fx-lsc__layer"
        :style="layerStyle(i - 1)"
        aria-hidden="true"
      ></span>
      <div class="fx-lsc__card"><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.fx-lsc {
  display: inline-block;
}
.fx-lsc__box {
  position: relative;
}
.fx-lsc__card {
  position: relative;
  z-index: 1;
  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 12%, var(--fx-surface, #fff));
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  transition: transform var(--dur-off, 224ms) cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-lsc__layer {
  position: absolute;
  inset: 0;
  border-radius: 16px;
  /* 阴影色取文字色与底色混合，深浅主题下都成立 */
  background: color-mix(in srgb, var(--fx-ink, #16181d) 75%, var(--fx-surface, #fff));
  opacity: 0.18;
  filter: blur(4px);
  transition-property: transform, opacity, filter;
  transition-duration: var(--dur-off, 224ms);
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--d-off, 0ms);
}
/* 中途移开指针时，各层从当前位移继续过渡，靠的是 CSS transition 本身 */
.fx-lsc:hover .fx-lsc__card,
.fx-lsc:active .fx-lsc__card,
.fx-lsc:focus-within .fx-lsc__card {
  transform: translateY(calc(var(--lift, 8px) * -1));
  transition-duration: var(--dur, 280ms);
}
.fx-lsc:hover .fx-lsc__layer,
.fx-lsc:active .fx-lsc__layer,
.fx-lsc:focus-within .fx-lsc__layer {
  transform: translateY(var(--ty, 0px));
  filter: blur(var(--blur-on, 4px));
  opacity: var(--alpha-on, 0.18);
  transition-duration: var(--dur, 280ms);
  transition-delay: var(--d-on, 0ms);
}
@media (prefers-reduced-motion: reduce) {
  .fx-lsc__card,
  .fx-lsc__layer {
    transition: none;
  }
  .fx-lsc:hover .fx-lsc__card,
  .fx-lsc:active .fx-lsc__card,
  .fx-lsc:focus-within .fx-lsc__card {
    transform: none;
  }
  .fx-lsc:hover .fx-lsc__layer,
  .fx-lsc:active .fx-lsc__layer,
  .fx-lsc:focus-within .fx-lsc__layer {
    transform: none;
    filter: blur(4px);
    opacity: 0.18;
  }
}
</style>
`;export{e as default};