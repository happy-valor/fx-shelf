var e=`<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 翻面时长，单位毫秒 */
    flipDuration?: number
    /** 3D 透视距离，数值越小翻面越夸张 */
    perspective?: number
    /** 翻转轴，y 为左右翻，x 为上下翻 */
    axis?: 'x' | 'y'
    /** 正反面内容退场和入场时的位移距离，单位像素 */
    contentOffset?: number
  }>(),
  { flipDuration: 520, perspective: 1200, axis: 'y', contentOffset: 8 },
)

const flipped = ref(false)
const frontHot = ref<HTMLButtonElement>()
const backHot = ref<HTMLButtonElement>()

// 内容补入方向跟着轴走：左右翻用 X 位移，上下翻用 Y 位移
const offsetVars = computed(() => ({
  '--fx-co-x': \`\${props.axis === 'y' ? props.contentOffset : 0}px\`,
  '--fx-co-y': \`\${props.axis === 'x' ? props.contentOffset : 0}px\`,
  // 正面 0%-50% 退场、背面 50%-100% 入场，各占一半时长
  '--fx-half': \`\${props.flipDuration / 2}ms\`,
}))

const innerStyle = computed(() => ({
  transform: \`\${props.axis === 'y' ? 'rotateY' : 'rotateX'}(\${flipped.value ? 180 : 0}deg)\`,
  transitionDuration: \`\${props.flipDuration}ms\`,
}))

function toggle() {
  const prev = flipped.value ? backHot.value : frontHot.value
  const next = flipped.value ? frontHot.value : backHot.value
  // 键盘翻面时旧面的热点会被禁用，焦点要跟着搬到新面
  const keepFocus = document.activeElement === prev
  flipped.value = !flipped.value
  // 等 DOM 更新后新面的热点才可用，否则 focus() 落在 disabled 的按钮上无效
  if (keepFocus) nextTick(() => next?.focus())
}

// 背面有按钮和链接：交互元素自己消化点击，不触发翻回
function onFaceClick(e: MouseEvent) {
  const t = e.target as HTMLElement | null
  if (!t) return
  // 热点按钮已 .stop，不会走到这里；槽位里的按钮和链接自己消化点击
  if (t.closest('button, a, input, select, textarea, [role="button"]')) return
  toggle()
}
<\/script>

<template>
  <div
    class="fx-flip"
    :class="{ 'fx-flip--x': props.axis === 'x', 'fx-flip--back': flipped }"
    :style="[offsetVars, { perspective: \`\${perspective}px\` }]"
  >
    <!-- 内层保持 3D 空间；中途再点只换目标角度，CSS 从当前角度接着补间 -->
    <div class="fx-flip__inner" :style="innerStyle">
      <div class="fx-flip__face fx-flip__face--front" :aria-hidden="flipped" @click="onFaceClick">
        <button
          ref="frontHot"
          type="button"
          class="fx-flip__hot"
          aria-label="查看详情"
          :disabled="flipped"
          @click.stop="toggle"
        ></button>
        <div class="fx-flip__content"><slot name="front" /></div>
      </div>
      <div class="fx-flip__face fx-flip__face--back" :aria-hidden="!flipped" @click="onFaceClick">
        <button
          ref="backHot"
          type="button"
          class="fx-flip__hot"
          aria-label="收起详情"
          :disabled="!flipped"
          @click.stop="toggle"
        ></button>
        <div class="fx-flip__content fx-flip__content--back"><slot name="back" /></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-flip {
  display: inline-block;
  max-width: 100%;
}
.fx-flip__inner {
  display: grid;
  transform-style: preserve-3d;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
}
/* 两面叠在同一格，行高自动取最大，翻面时不跳高 */
.fx-flip__face {
  grid-area: 1 / 1;
  position: relative;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.08);
  backface-visibility: hidden;
}
.fx-flip__face--back {
  transform: rotateY(180deg);
}
.fx-flip--x .fx-flip__face--back {
  transform: rotateX(180deg);
}
.fx-flip__hot {
  position: absolute;
  inset: 0;
  z-index: 1;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: transparent;
  cursor: pointer;
}
.fx-flip__hot:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -3px;
}
.fx-flip__content {
  position: relative;
  z-index: 2;
  padding: 18px 20px;
  color: var(--fx-ink, #16181d);
  transition-property: transform, opacity;
  transition-duration: var(--fx-half, 260ms);
  transition-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
}
/* 背面长文本在卡片内部滚，卡片尺寸不变 */
.fx-flip__content--back {
  overflow-y: auto;
}
.fx-flip--back .fx-flip__face--front .fx-flip__content {
  transform: translate(calc(-1 * var(--fx-co-x, 8px)), calc(-1 * var(--fx-co-y, 0px)));
  opacity: 0;
}
.fx-flip__face--back .fx-flip__content {
  transform: translate(var(--fx-co-x, 8px), var(--fx-co-y, 0px));
  opacity: 0;
  transition-delay: var(--fx-half, 260ms);
}
.fx-flip--back .fx-flip__face--back .fx-flip__content {
  transform: none;
  opacity: 1;
}
/* 隐藏的面不吃点击，也不接键盘 */
.fx-flip:not(.fx-flip--back) .fx-flip__face--back,
.fx-flip--back .fx-flip__face--front {
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .fx-flip__inner,
  .fx-flip__face {
    transform: none !important;
    transition: none;
  }
  .fx-flip__content {
    transform: none !important;
    transition-property: opacity;
    transition-duration: 0.15s !important;
    transition-delay: 0s !important;
  }
}
</style>
`;export{e as default};