var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 头像直径，单位 px */
    size?: number
    /** 相邻头像重叠比例，0 到 0.5；越大堆叠越密 */
    overlap?: number
    /** 悬停头像向上抬起的距离，单位 px */
    lift?: number
    /** 相邻头像向两侧让开的距离，单位 px */
    spread?: number
    /** 最多显示的头像数量，超出后折叠为 +N */
    maxVisible?: number
  }>(),
  { size: 36, overlap: 0.35, lift: 10, spread: 14, maxVisible: 5 },
)

const members = [
  { name: '林岚', initial: '林' },
  { name: '周航', initial: '周' },
  { name: '陈默', initial: '陈' },
]

const root = ref<HTMLDivElement>()
// -1 表示没有悬停；等于 visibleCount 时表示悬停的是 +N 折叠头像
const hoverIndex = ref(-1)
const avail = ref(0)
let ro: ResizeObserver | undefined

// overlap 超过 0.5 时后面的头像会被完全压住，按上限处理
const step = computed(() => props.size * (1 - Math.min(0.5, Math.max(0, props.overlap))))

// 排满 maxVisible（外加 +N 时）应占的宽度。盒子按这个宽度撑住，测到的宽度才不随已显示数量变化，
// 否则少画一个 → 宽度变小 → 又少画一个，会自己缩下去回不来
const natural = computed(() => {
  const limit = Math.max(1, Math.min(props.maxVisible, members.length))
  return props.size + (limit + (members.length > limit ? 1 : 0) - 1) * step.value
})

const visibleCount = computed(() => {
  const limit = Math.max(1, Math.min(props.maxVisible, members.length))
  if (!avail.value) return limit
  // 单行放不下就少画几个、余下的折进 +N，不折行才不会撑破容器
  // 加 1px 容差：浏览器把盒宽吸附到 .1875 这类刻度上，正好放得下时会差一点点被误判
  const fit = Math.floor((avail.value - props.size + 1) / step.value) + 1
  return Math.max(1, Math.min(limit, fit))
})
const hidden = computed(() => members.length - visibleCount.value)
const visible = computed(() => members.slice(0, visibleCount.value))
const slots = computed(() => visibleCount.value + (hidden.value > 0 ? 1 : 0))

// 让开量只按名次算：邻居全额，第二邻居 55%，第三邻居 25%，更远不动
const offsets = computed(() =>
  Array.from({ length: slots.value }, (_, j) => {
    const d = j - hoverIndex.value
    const k = Math.abs(d)
    const away = hoverIndex.value >= 0 && k > 0
    const ratio = k === 1 ? 1 : k === 2 ? 0.55 : k === 3 ? 0.25 : 0
    return {
      tx: away ? Math.sign(d) * props.spread * ratio : 0,
      ty: d === 0 ? -props.lift : 0,
      s: d === 0 ? (j === visibleCount.value ? 1.08 : 1.1) : 1,
      // 抬起 220ms、让开 260ms；整组离开后统一 300ms 反向回位，不等进入动画走完
      tdur: hoverIndex.value < 0 ? 300 : d === 0 ? 220 : 260,
      sdur: hoverIndex.value < 0 ? 300 : 260,
    }
  }),
)

function btnStyle(j: number) {
  const o = offsets.value[j]!
  return {
    width: \`\${props.size}px\`,
    height: \`\${props.size}px\`,
    marginLeft: j ? \`\${step.value - props.size}px\` : '0',
    // 字号 ≤ size×(1-2×overlap)：字母不能被相邻头像切掉半笔，看起来像缺字
    fontSize: \`\${Math.max(10, Math.round(props.size * 0.3))}px\`,
    // 默认越靠前压得越高；被悬停的那个临时升到最顶，完整露出圆形边缘
    zIndex: hoverIndex.value === j ? slots.value + 1 : slots.value - j,
    '--tx': \`\${o.tx}px\`,
    '--ty': \`\${o.ty}px\`,
    '--s': \`\${o.s}\`,
    '--tdur': \`\${o.tdur}ms\`,
    '--sdur': \`\${o.sdur}ms\`,
  }
}

function enter(j: number, e: PointerEvent) {
  // 触屏没有持续悬停，保持静态堆叠
  if (e.pointerType === 'touch') return
  hoverIndex.value = j
}

function leave() {
  hoverIndex.value = -1
}

onMounted(() => {
  ro = new ResizeObserver((entries) => (avail.value = entries[0]!.contentRect.width))
  ro.observe(root.value!)
})
onBeforeUnmount(() => ro?.disconnect())
<\/script>

<template>
  <!-- 感应只放在整行上：离开整组才统一回位，头像间移动不闪回 -->
  <div ref="root" class="fx-ava" :style="{ maxWidth: \`\${natural}px\`, paddingTop: \`\${lift + 6}px\` }" @pointerleave="leave">
    <button v-for="(m, j) in visible" :key="m.name" type="button" class="fx-ava__btn" :class="{ 'is-lift': hoverIndex === j }"
      :style="btnStyle(j)" :aria-label="m.name" @pointerenter="enter(j, $event)" @focus="hoverIndex = j" @blur="leave">
      <span aria-hidden="true">{{ m.initial }}</span>
    </button>
    <button v-if="hidden > 0" type="button" class="fx-ava__btn fx-ava__more" :class="{ 'is-lift': hoverIndex === visibleCount }"
      :style="btnStyle(visibleCount)" :aria-label="\`另有 \${hidden} 人\`" @pointerenter="enter(visibleCount, $event)"
      @focus="hoverIndex = visibleCount" @blur="leave">
      <span aria-hidden="true">+{{ hidden }}</span>
    </button>
  </div>
</template>

<style scoped>
.fx-ava {
  display: inline-flex;
  align-items: center;
  width: 100%;
  max-width: 100%;
}
.fx-ava__btn {
  box-sizing: border-box;
  position: relative;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transform: translate(var(--tx, 0), var(--ty, 0)) scale(var(--s, 1));
  box-shadow: 0 1px 4px color-mix(in srgb, var(--fx-ink, #16181d) 12%, transparent);
  transition: transform var(--tdur, 300ms) cubic-bezier(0.2, 0.8, 0.2, 1),
    box-shadow var(--sdur, 300ms) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-ava__btn.is-lift {
  box-shadow: 0 8px 18px color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent);
}
.fx-ava__btn:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  /* 抬起、放大、让开全是 transform，一并关掉；阴影加深不是位移，留着当悬停反馈 */
  .fx-ava__btn {
    transform: none;
    transition: none;
  }
}
</style>
`;export{e as default};