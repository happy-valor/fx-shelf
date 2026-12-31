var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 手风琴项列表，每项有标题和展开内容 */
    items?: Array<{ title: string; body: string }>
    /** 内容高度动画时长，单位毫秒 */
    duration?: number
    /** 高度和图标变形使用的主缓动曲线 */
    easing?: string
    /** 是否允许多个面板同时展开 */
    multiple?: boolean
    /** 加减号图标的尺寸，单位像素 */
    iconSize?: number
  }>(),
  {
    items: () => [],
    duration: 320,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    multiple: false,
    iconSize: 18,
  },
)

const open = ref<boolean[]>([])
// 只在事件里读，不需要响应式
const panelEls: HTMLElement[] = []
const bodyEls: HTMLElement[] = []
let ro: ResizeObserver | null = null

function reduced() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

function animatePanel(i: number, expand: boolean) {
  const panel = panelEls[i]
  const body = bodyEls[i]
  if (!panel || !body) return
  const target = expand ? body.offsetHeight : 0
  if (reduced()) {
    panel.style.transition = 'none'
    panel.style.height = \`\${target}px\`
    return
  }
  // 起点取实时渲染高度，快速连点从半程接着走，不跳变
  panel.style.height = \`\${panel.offsetHeight}px\`
  void panel.offsetHeight
  // 收起时高度延迟 40ms，让内容先淡出再被裁，避免文字硬切
  panel.style.transition = expand
    ? \`height \${props.duration}ms \${props.easing}\`
    : \`height \${props.duration}ms \${props.easing} 40ms\`
  panel.style.height = \`\${target}px\`
}

function toggle(i: number) {
  const expand = !open.value[i]
  if (expand && !props.multiple) {
    open.value.forEach((v, k) => {
      if (v && k !== i) {
        open.value[k] = false
        animatePanel(k, false)
      }
    })
  }
  open.value[i] = expand
  animatePanel(i, expand)
}

onMounted(() => {
  // 窗口缩放、内容换行会改变自然高度，展开项跟着平滑补到新高度
  ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const i = bodyEls.indexOf(e.target as HTMLElement)
      const panel = panelEls[i]
      if (!panel || !open.value[i] || reduced()) continue
      panel.style.height = \`\${(e.target as HTMLElement).offsetHeight}px\`
    }
  })
  bodyEls.forEach((el) => el && ro!.observe(el))
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
})
<\/script>

<template>
  <div class="fx-acc" :style="{ '--fx-acc-ease': easing }">
    <div
      v-for="(item, i) in items"
      :key="i"
      class="fx-acc__item"
      :class="{ 'is-open': open[i] }"
    >
      <button
        type="button"
        class="fx-acc__head"
        :aria-expanded="open[i] ? 'true' : 'false'"
        @click="toggle(i)"
      >
        <span class="fx-acc__title">{{ item.title }}</span>
        <span
          class="fx-acc__icon"
          aria-hidden="true"
          :style="{ width: \`\${iconSize}px\`, height: \`\${iconSize}px\` }"
        >
          <span class="fx-acc__bar fx-acc__bar--h"></span>
          <span class="fx-acc__bar fx-acc__bar--v"></span>
        </span>
      </button>
      <!-- 高度动画只在外层，padding 放内层，展开时上下间距不跳变 -->
      <div :ref="(el) => void (el && (panelEls[i] = el as HTMLElement))" class="fx-acc__panel">
        <div :ref="(el) => void (el && (bodyEls[i] = el as HTMLElement))" class="fx-acc__body">
          {{ item.body }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fx-acc {
  max-width: 100%;
  color: var(--fx-ink, #16181d);
}
.fx-acc__head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 13px 10px;
  border: 0;
  border-bottom: 1px solid var(--fx-line, #d9dce1);
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.2s ease;
}
.fx-acc__head:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff));
}
.fx-acc__head:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
}
/* 底部细线：展开时从中心向两端展开并变成强调色，收起时向中心收回 */
.fx-acc__head::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--fx-accent, #e5482d);
  transform: scaleX(0);
  transition:
    transform 240ms var(--fx-acc-ease, cubic-bezier(0.22, 1, 0.36, 1)),
    background-color 240ms var(--fx-acc-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.fx-acc__item.is-open .fx-acc__head::after {
  transform: scaleX(1);
  transition-duration: 280ms;
}
.fx-acc__icon {
  position: relative;
  flex: none;
}
.fx-acc__bar {
  position: absolute;
  background: var(--fx-ink, #16181d);
}
.fx-acc__bar--h {
  left: 0;
  right: 0;
  top: 50%;
  height: 2px;
  margin-top: -1px;
}
/* 竖线旋 90° 同时 scaleY 到 0，最终与横线重合形成减号 */
.fx-acc__bar--v {
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  margin-left: -1px;
  transform-origin: center;
  transition: transform 260ms var(--fx-acc-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.fx-acc__item.is-open .fx-acc__bar--v {
  transform: rotate(90deg) scaleY(0);
}
.fx-acc__panel {
  height: 0;
  overflow: hidden;
}
/* 收起用基础态的 180ms 无延迟；展开用 is-open 上的 220ms 延迟 60ms */
.fx-acc__body {
  padding: 12px 10px 16px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  opacity: 0;
  transform: translateY(-8px);
  transition:
    transform 180ms var(--fx-acc-ease, cubic-bezier(0.22, 1, 0.36, 1)),
    opacity 180ms var(--fx-acc-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.fx-acc__item.is-open .fx-acc__body {
  opacity: 1;
  transform: translateY(0);
  transition:
    transform 220ms var(--fx-acc-ease, cubic-bezier(0.22, 1, 0.36, 1)) 60ms,
    opacity 220ms var(--fx-acc-ease, cubic-bezier(0.22, 1, 0.36, 1)) 60ms;
}
@media (prefers-reduced-motion: reduce) {
  .fx-acc__body,
  .fx-acc__head::after,
  .fx-acc__bar--v,
  .fx-acc__head {
    transition: none;
  }
}
</style>
`;export{e as default};