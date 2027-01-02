var e=`<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 描边粗细，单位 px */
    strokeWidth?: number
    /** 悬停时从下往上灌满的毫秒数 */
    fillDuration?: number
    /** 离开时填充向下收回的毫秒数 */
    exitDuration?: number
    /** 填充层取哪个主题语义色 */
    fillMode?: 'accent' | 'text' | 'line'
  }>(),
  { strokeWidth: 1.5, fillDuration: 420, exitDuration: 260, fillMode: 'accent' },
)

const fillColors: Record<NonNullable<typeof props.fillMode>, string> = {
  accent: 'var(--fx-accent, #e5482d)',
  text: 'var(--fx-ink, #16181d)',
  line: 'var(--fx-line, #d9dce1)',
}

const fontsReady = ref(false)

onMounted(() => {
  // 字体加载完之前笔画轮廓宽度会跳变，所以等内容字体就绪再显示
  if (!document.fonts) {
    fontsReady.value = true
    return
  }
  document.fonts.ready.then(() => {
    fontsReady.value = true
  })
})
<\/script>

<template>
  <span
    class="fx-sf"
    :class="{ 'fx-sf--ready': fontsReady }"
    tabindex="0"
    :style="{
      '--fx-sf-stroke': \`min(\${strokeWidth}px, 0.06em)\`,
      '--fx-sf-fill-color': fillColors[fillMode],
      '--fx-sf-in': \`\${fillDuration}ms\`,
      '--fx-sf-out': \`\${exitDuration}ms\`,
    }"
  >
    <!-- 填充层垫在下面；描边层叠在上面，轮廓不会被填充色盖住 -->
    <span class="fx-sf__fill" aria-hidden="true"><slot /></span>
    <span class="fx-sf__text"><slot /></span>
  </span>
</template>

<style scoped>
.fx-sf {
  position: relative;
  display: inline-block;
  line-height: 1.3;
  color: var(--fx-ink, #16181d);
  opacity: 0;
  transition: opacity 0.2s ease;
}
.fx-sf--ready {
  opacity: 1;
}
.fx-sf:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 4px;
}
.fx-sf__text {
  position: relative;
  z-index: 1;
  color: transparent;
  transition: -webkit-text-stroke-color var(--fx-sf-out) cubic-bezier(0.4, 0, 0.2, 1);
  /* 0.06em 上限防止描边相对小字号过粗、笔画粘连 */
  -webkit-text-stroke: var(--fx-sf-stroke) color-mix(in srgb, var(--fx-ink, #16181d) 50%, var(--fx-surface, #fff));
}
.fx-sf__fill {
  position: absolute;
  inset: 0;
  z-index: 0;
  color: var(--fx-sf-fill-color);
  clip-path: inset(100% 0 0 0);
  transition: clip-path var(--fx-sf-out) cubic-bezier(0.4, 0, 0.2, 1);
}
/* 填满后描边跟着变色，不留一圈灰边 */
.fx-sf:hover .fx-sf__text,
.fx-sf:focus-visible .fx-sf__text {
  -webkit-text-stroke-color: var(--fx-sf-fill-color);
}
.fx-sf:hover .fx-sf__fill,
.fx-sf:focus-visible .fx-sf__fill {
  clip-path: inset(0 0 0 0);
  transition-duration: var(--fx-sf-in);
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-sf,
  .fx-sf__fill {
    transition: none;
  }
}
</style>
`;export{e as default};