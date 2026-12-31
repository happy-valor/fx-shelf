var e=`<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 抽屉面板宽度，单位 px；窄屏时自动不超过容器 80% */
    width?: number
    /** 主内容后退时向右位移，单位 px；同时决定 Z 轴后退量 */
    depth?: number
    /** 主内容后退时的缩放比例，0.9～1 之间 */
    scale?: number
    /** 抽屉滑出和主内容后退时长，单位 ms */
    openDuration?: number
    /** 抽屉收回和主内容恢复时长，单位 ms */
    closeDuration?: number
  }>(),
  { width: 280, depth: 18, scale: 0.96, openDuration: 360, closeDuration: 260 },
)

const open = ref(false)

function toggle() {
  open.value = !open.value
}

// 开用减速曲线、关用加速曲线，同一元素只能挂一组 transition，时长按状态用内联样式给
const dur = computed(() => \`\${open.value ? props.openDuration : props.closeDuration}ms\`)
const panelStyle = computed(() => ({
  width: \`min(\${props.width}px, 80%)\`,
  transitionDuration: dur.value,
}))
const contentStyle = computed(() => ({
  // Z 轴后退量跟 depth 联动，配 stage 的 perspective 才退得出纵深
  transform: open.value
    ? \`translate3d(\${props.depth}px, 0, \${-props.depth * 1.5}px) scale(\${props.scale})\`
    : 'translate3d(0, 0, 0) scale(1)',
  transitionDuration: dur.value,
}))
<\/script>

<template>
  <!-- 打开时遮罩盖住整个主内容，点主内容就等于点遮罩，所以根节点统一切换 -->
  <div class="fx-drawer" :class="{ 'is-open': open }" @click="toggle">
    <div class="fx-drawer__stage">
      <div class="fx-drawer__content" :style="contentStyle">
        <slot name="content" />
        <div class="fx-drawer__scrim" :style="{ transitionDuration: dur }" aria-hidden="true" />
      </div>
    </div>

    <!-- 面板里点条目不该关抽屉，只有关闭钮切状态 -->
    <aside class="fx-drawer__panel" :style="panelStyle" aria-label="目录" @click.stop>
      <!-- 把手贴在面板右缘外，面板滑到哪它跟到哪：关着时正好露出 44px -->
      <button type="button" class="fx-drawer__handle" :aria-expanded="open" aria-label="目录" @click="toggle">
        <span class="fx-drawer__mark" aria-hidden="true" />
        <span class="fx-drawer__word">目录</span>
      </button>
      <div class="fx-drawer__bar">
        <button type="button" class="fx-drawer__close" aria-label="关闭目录" @click="toggle">×</button>
      </div>
      <div class="fx-drawer__body"><slot name="drawer" /></div>
    </aside>
  </div>
</template>

<style scoped>
.fx-drawer {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff));
}
/* 透视包裹层本身不动，只给主内容的 Z 轴后退提供纵深 */
.fx-drawer__stage {
  position: absolute;
  inset: 0;
  perspective: 1200px;
}
.fx-drawer__content {
  position: relative;
  height: 100%;
  overflow: hidden;
  /* 左侧留出把手区，正文不会被压住；下内边距略大，居中时内容自然偏上，卡片里不显得下沉 */
  padding: 20px 24px 36px 60px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  transform-origin: 50% 50%;
  /* 插槽内容多为一段标题+正文，纵向居中让关闭态的主视图不空半边 */
  display: flex;
  flex-direction: column;
  justify-content: center;
  box-shadow: 0 1px 3px color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent);
}
.fx-drawer.is-open .fx-drawer__content {
  opacity: 0.92;
  box-shadow: 0 18px 44px color-mix(in srgb, var(--fx-ink, #16181d) 26%, transparent);
}
/* 遮罩在主内容层里面，跟着内容一起后退，颜色取文字色 */
.fx-drawer__scrim {
  position: absolute;
  inset: 0;
  background: var(--fx-ink, #16181d);
  opacity: 0;
  pointer-events: none;
}
.fx-drawer.is-open .fx-drawer__scrim {
  opacity: 0.18;
  pointer-events: auto;
  cursor: pointer;
}
.fx-drawer__panel {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  transform: translateX(-100%);
  background: var(--fx-surface, #fff);
  border-right: 1px solid var(--fx-line, #d9dce1);
  /* 收起时面板在视口外，投影若常驻会在左缘铺出一整条灰带，只在打开后加 */
  box-shadow: none;
}
.fx-drawer.is-open .fx-drawer__panel {
  transform: translateX(0);
  box-shadow: 10px 0 30px color-mix(in srgb, var(--fx-ink, #16181d) 16%, transparent);
}
.fx-drawer__handle {
  position: absolute;
  left: 100%;
  top: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 44px;
  padding: 12px 0;
  transform: translateY(-50%);
  background: var(--fx-surface, #fff);
  border: 1px solid var(--fx-line, #d9dce1);
  border-left: 0;
  border-radius: 0 12px 12px 0;
  box-shadow: 4px 0 14px color-mix(in srgb, var(--fx-ink, #16181d) 10%, transparent);
  color: var(--fx-ink, #16181d);
  font: inherit;
  cursor: pointer;
}
.fx-drawer__mark {
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background: var(--fx-accent, #e5482d);
}
.fx-drawer__word {
  width: 1.2em;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: break-word;
}
.fx-drawer__handle:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -4px;
}
.fx-drawer__bar {
  flex: none;
  display: flex;
  justify-content: flex-end;
  padding: 10px 10px 0;
}
.fx-drawer__close {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, transparent);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 17px;
  line-height: 1;
  cursor: pointer;
}
.fx-drawer__close:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 12%, transparent);
}
.fx-drawer__close:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-drawer__body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 16px 16px;
}
/* 只动 transform/opacity/box-shadow，不碰布局；动画中连点时 transition 从当前值继续 */
.fx-drawer__content,
.fx-drawer__scrim,
.fx-drawer__panel {
  transition-property: transform, opacity, box-shadow;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-drawer:not(.is-open) .fx-drawer__content,
.fx-drawer:not(.is-open) .fx-drawer__scrim,
.fx-drawer:not(.is-open) .fx-drawer__panel {
  transition-timing-function: cubic-bezier(0.4, 0, 1, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-drawer__content,
  .fx-drawer__scrim,
  .fx-drawer__panel {
    transition: none;
  }
}
</style>
`;export{e as default};