var e=`<script setup lang="ts">
import {
  computed, inject, onBeforeUnmount, onMounted, provide, ref, useSlots, watch,
  type ComputedRef, type Ref,
} from 'vue'

const props = withDefaults(
  defineProps<{
    /** 单个节点展开或收起的基础动画时长，单位毫秒 */
    duration?: number
    /** 同级子节点依次入场或退场的间隔，单位毫秒 */
    stagger?: number
    /** 子级缩进距离，也是子节点滑出和滑回的位移距离，单位像素 */
    indent?: number
    /** 连接线粗细，单位像素 */
    lineWidth?: number
  }>(),
  { duration: 260, stagger: 40, indent: 24, lineWidth: 1 },
)

interface Cfg { duration: number; stagger: number; indent: number; lineWidth: number }
interface TreeCtx { expanded: Ref<boolean>; cfg: ComputedRef<Cfg>; kids: HTMLElement[] }

// 递归实例靠注入串起来：子级沿用根节点的参数、父级收起时后代跟着反向收起、
// 展开顺序的错开延迟由父级写在子级根元素上
const ctxKey = Symbol('fx-tree')
const parent = inject<TreeCtx | null>(ctxKey, null)
const eff = computed<Cfg>(() => (parent ? parent.cfg.value : props))
const expanded = ref(false)
const ctx: TreeCtx = { expanded, cfg: computed(() => eff.value), kids: [] }
provide(ctxKey, ctx)

const rootEl = ref<HTMLElement>()
onMounted(() => parent?.kids.push(rootEl.value!))
onBeforeUnmount(() => {
  const i = parent ? parent.kids.indexOf(rootEl.value!) : -1
  if (i >= 0 && parent) parent.kids.splice(i, 1)
})

const slots = useSlots()
// 没有默认插槽就是叶子：不出三角、不可点
const hasKids = computed(() => !!slots.default)
// 自身是否挂在展开着的父级下：连接线画不画、行滑不滑都看这个；根节点恒为真
const attached = computed(() => (parent ? parent.expanded.value : true))

// 入场从上往下、退场从下往上；过渡反着走会从当前进度继续，不跳变
function setOpen(v: boolean) {
  const n = ctx.kids.length
  ctx.kids.forEach((el, i) => el.style.setProperty('--d', \`\${(v ? i : n - 1 - i) * eff.value.stagger}ms\`))
  expanded.value = v
}
watch(() => parent?.expanded.value, (v) => { if (v === false) setOpen(false) })

const vars = computed(() => ({
  '--dur': \`\${eff.value.duration}ms\`,
  '--indent': \`\${eff.value.indent}px\`,
  // 粗细不足 1 像素时线会看不见，兜底按 1 渲染
  '--lw': \`\${Math.max(1, eff.value.lineWidth)}px\`,
}))
<\/script>

<template>
  <div
    ref="rootEl"
    class="fx-tree"
    :class="{ 'is-open': expanded, 'is-in': attached, 'fx-tree--top': !parent }"
    :style="vars"
  >
    <div class="fx-tree__entry">
      <i class="fx-tree__conn" aria-hidden="true"></i>
      <button
        v-if="hasKids"
        type="button"
        class="fx-tree__row"
        :aria-expanded="expanded"
        @click="setOpen(!expanded)"
      >
        <i class="fx-tree__caret" aria-hidden="true"></i>
        <span class="fx-tree__text"><slot name="label" /></span>
      </button>
      <span v-else class="fx-tree__row fx-tree__row--leaf"><slot name="label" /></span>
      <i v-if="hasKids" class="fx-tree__stub" aria-hidden="true"></i>
    </div>
    <!-- 子级常驻不销毁，收起只是把行轨道压到 0，反复点击才能从当前进度反向播 -->
    <div class="fx-tree__kids">
      <div class="fx-tree__clip"><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.fx-tree {
  --ease: cubic-bezier(0.22, 0.61, 0.36, 1);
  position: relative;
  color: var(--fx-ink, #16181d);
}
.fx-tree__entry {
  position: relative;
  display: flex;
}
.fx-tree__conn {
  position: relative;
  flex: none;
  width: 10px;
}
/* 垂直连接线：行高的 50% 正好到行的中心，行文字换行变高时端点跟着走 */
.fx-tree__conn::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: var(--lw, 1px);
  height: 50%;
  background: var(--fx-line, #d9dce1);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform calc(var(--dur, 260ms) * 0.65) var(--ease) var(--d, 0ms);
}
/* 水平连接线：垂直线长到约 30% 时起步，所以延迟比它晚 0.2 个时长 */
.fx-tree__conn::after {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  width: 100%;
  height: var(--lw, 1px);
  background: var(--fx-line, #d9dce1);
  transform: translateY(-50%) scaleX(0);
  transform-origin: left;
  transition: transform calc(var(--dur, 260ms) * 0.45) var(--ease) calc(var(--d, 0ms) + var(--dur, 260ms) * 0.2);
}
.fx-tree.is-in .fx-tree__conn::before { transform: scaleY(1); }
.fx-tree.is-in .fx-tree__conn::after { transform: translateY(-50%) scaleX(1); }
.fx-tree--top .fx-tree__conn { display: none; }
.fx-tree__row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-height: 34px;
  padding: 2px 8px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  text-align: left;
  transform: translateX(calc(var(--indent, 24px) * -1));
  opacity: 0;
  transition-property: transform, opacity;
  transition-duration: calc(var(--dur, 260ms) * 0.75);
  transition-timing-function: var(--ease);
  transition-delay: calc(var(--d, 0ms) + var(--dur, 260ms) * 0.2);
}
button.fx-tree__row { cursor: pointer; }
button.fx-tree__row:hover {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, transparent);
}
.fx-tree__row:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
}
.fx-tree.is-in .fx-tree__row {
  transform: none;
  opacity: 1;
}
.fx-tree__caret {
  flex: none;
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 5px 0 5px 6px;
  border-color: transparent transparent transparent var(--fx-ink, #16181d);
  transition-property: transform, border-color;
  transition-duration: calc(var(--dur, 260ms) * 0.7);
  transition-timing-function: var(--ease);
}
.fx-tree.is-open .fx-tree__caret {
  transform: rotate(90deg);
  border-left-color: var(--fx-accent, #e5482d);
}
/* 收起时行下方留一小段短线，提示这里还有子级 */
.fx-tree__stub {
  position: absolute;
  left: var(--indent, 24px);
  top: 100%;
  width: var(--lw, 1px);
  height: 8px;
  background: var(--fx-line, #d9dce1);
  transform-origin: top;
  transition: transform calc(var(--dur, 260ms) * 0.3) var(--ease);
}
.fx-tree.is-open .fx-tree__stub { transform: scaleY(0); }
/* 收起时子级行轨道压到 0；visibility 延迟到时长末尾再切，收起过程中仍可看见 */
.fx-tree__kids {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition: grid-template-rows var(--dur, 260ms) var(--ease), visibility 0s linear var(--dur, 260ms);
}
.fx-tree.is-open .fx-tree__kids {
  grid-template-rows: 1fr;
  visibility: visible;
  transition: grid-template-rows var(--dur, 260ms) var(--ease), visibility 0s;
}
.fx-tree__clip {
  overflow: hidden;
  min-height: 0;
  padding-left: var(--indent, 24px);
}
@media (prefers-reduced-motion: reduce) {
  .fx-tree__conn::before,
  .fx-tree__conn::after,
  .fx-tree__row,
  .fx-tree__caret,
  .fx-tree__stub,
  .fx-tree__kids {
    transition: none;
  }
}
</style>
`;export{e as default};