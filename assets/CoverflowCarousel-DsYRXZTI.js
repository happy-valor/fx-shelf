var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 相邻封面中心间距，单位 px */
    spacing?: number
    /** 左右封面绕 Y 轴侧转角度，单位 deg */
    sideAngle?: number
    /** 侧封面相对中心封面的缩放比例 */
    depthScale?: number
    /** 封面切换动画时长，单位毫秒 */
    transitionDuration?: number
    /** 是否在首尾之间循环切换 */
    loop?: boolean
    /** 封面列表，每项有标题 title 和角标 tag，列表长度即封面数量 */
    items?: Array<{ title: string; tag: string }>
  }>(),
  { spacing: 120, sideAngle: 45, depthScale: 0.82, transitionDuration: 480, loop: true },
)

const root = ref<HTMLElement>()
const active = ref(0)
const reduced = ref(false)
const boxW = ref(0) // 舞台实时宽度，未测得前按 spacing 原值排布
let mq: MediaQueryList | null = null,
  ro: ResizeObserver | null = null

const count = computed(() => props.items?.length ?? 0)
// 窄容器里封面本身也收窄，保证中心加两侧能并排放下、不互相压住
const cardW = computed(() => (boxW.value ? Math.min(144, Math.max(boxW.value / 3 - 8, 72)) : 144))
// 窄容器里把间距收到刚好不让侧封面出界，当前封面仍居中
const effSpacing = computed(() => (boxW.value ? Math.max(60, Math.min(props.spacing, boxW.value / 2 - cardW.value / 2 - 4)) : props.spacing))
// 第二排只在完全放得下时才渲染，折圈后最远排也不超过封面数的一半，避免两张封面叠到同一排
const halfRanks = computed(() => Math.min(boxW.value && boxW.value / 2 - cardW.value / 2 < effSpacing.value * 1.8 ? 1 : 2, Math.floor(count.value / 2)))

// 环形偏移：折到离当前封面最近的一圈，2 张时不折（另一张总在对面）；
// loop=false 时不折圈，换到另一头时封面从外侧平移进来而不是横跨整排
function offsetOf(i: number) {
  const n = count.value
  if (!props.loop || n <= 2) return i - active.value
  const raw = (i - active.value + n) % n
  return raw > n / 2 ? raw - n : raw
}

const covers = computed(() =>
  Array.from({ length: count.value }, (_, i) => {
    const off = offsetOf(i)
    const far = Math.abs(off) >= 2
    // 减弱动态时不做侧转、滑动和缩放：所有封面平铺在中心，只有当前封面压在最上层、带强调色边框
    const flat = reduced.value
    const slide = flat ? 0 : off * effSpacing.value * (far ? 1.8 + (Math.abs(off) - 2) * 1.4 : 1)
    const tilt = flat || !off ? 0 : Math.sign(off) * props.sideAngle * (far ? 1.25 : 1)
    return {
      style: {
        transform: \`translateX(-50%) translateX(\${slide}px) rotateY(\${tilt}deg) scale(\${flat || off === 0 ? 1 : far ? props.depthScale * 0.85 : props.depthScale})\`,
        opacity: !flat && far ? 0.55 : 1,
        // 按离中心的远近即时决定叠放顺序，减弱动态没有侧转也要压对
        zIndex: count.value - Math.abs(off),
        transitionDuration: reduced.value ? '0ms' : \`\${props.transitionDuration}ms\`,
      },
    }
  }),
)

// 只渲染中心往两侧各 halfRanks 排内的封面，其余的画出去也看不见
const visible = computed(() => {
  const list: number[] = []
  for (let r = -halfRanks.value; r <= halfRanks.value; r++) {
    const i = props.loop ? (active.value + r + count.value * 2) % count.value : active.value + r
    // 2 张时左右两排是同一张，去重避免重复 key
    if (i >= 0 && i < count.value && !list.includes(i)) list.push(i)
  }
  return list
})

const canPrev = computed(() => count.value > 1 && (props.loop || active.value > 0))
const canNext = computed(() => count.value > 1 && (props.loop || active.value < count.value - 1))

function go(step: number) {
  const next = active.value + step
  if (props.loop) active.value = (next + count.value) % count.value
  else if (next >= 0 && next < count.value) active.value = next
  // 不排队：连续点击时 transition 以当前视觉位置为起点重新插值到新目标
}

function select(i: number) {
  if (i === active.value) return
  const n = count.value
  let d = i - active.value
  if (props.loop && n > 2 && Math.abs(d) > n / 2) d += d > 0 ? -n : n
  go(d)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') go(1)
  else if (e.key === 'ArrowLeft') go(-1)
}
function onMotionChange(e: MediaQueryListEvent) {
  reduced.value = e.matches
}

onMounted(() => {
  const el = root.value
  if (el) {
    // 宽度决定实际间距与可见排数；变窄时少画几张，并保持当前封面居中
    ro = new ResizeObserver(([en]) => (boxW.value = Math.round(en.contentRect.width)))
    ro.observe(el)
  }
  mq = matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  mq.addEventListener('change', onMotionChange)
})

onBeforeUnmount(() => {
  ro?.disconnect()
  mq?.removeEventListener('change', onMotionChange)
  mq = null
})
<\/script>

<template>
  <div ref="root" class="fx-cov" tabindex="0" role="group" :aria-label="\`封面流，第 \${active + 1} 张，共 \${count} 张，可用左右方向键切换\`" @keydown="onKey">
    <div class="fx-cov__stage">
      <button v-for="s in visible" :key="s" type="button" class="fx-cov__card" :class="{ 'is-active': s === active }" :style="covers[s]!.style" :tabindex="s === active ? 0 : -1" :aria-hidden="s === active ? undefined : 'true'" @click="s === active ? go(1) : select(s)">
        <span class="fx-cov__shape" aria-hidden="true"></span>
        <span class="fx-cov__lines" aria-hidden="true"></span>
        <span class="fx-cov__tag" aria-hidden="true">{{ items?.[s]?.tag }}</span>
        <span class="fx-cov__title">{{ items?.[s]?.title }}</span>
      </button>
    </div>
    <div v-if="count > 1" class="fx-cov__nav">
      <button type="button" class="fx-cov__arrow" :disabled="!canPrev" aria-label="上一张" @click="go(-1)"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
      <span class="fx-cov__page">{{ active + 1 }} / {{ count }}</span>
      <button type="button" class="fx-cov__arrow" :disabled="!canNext" aria-label="下一张" @click="go(1)"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
    </div>
  </div>
</template>

<style scoped>
.fx-cov {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 100%;
  color: var(--fx-ink, #16181d);
}
.fx-cov:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 4px;
}
.fx-cov__stage {
  position: relative;
  width: 100%;
  height: 178px;
  perspective: 1200px;
  transform-style: preserve-3d;
}
.fx-cov__card {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: min(144px, max(72px, calc(100% / 3 - 8px)));
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 70%, transparent);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
  box-shadow: 0 10px 22px rgb(0 0 0 / 0.16);
  color: inherit;
  font: inherit;
  overflow: hidden;
  backface-visibility: hidden;
  cursor: pointer;
  transition-property: transform, opacity;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-cov__card.is-active {
  border-color: var(--fx-accent, #e5482d);
}
.fx-cov__card:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-cov__shape {
  position: absolute;
  top: 20px;
  left: 50%;
  width: 68px;
  height: 68px;
  margin-left: -34px;
  border-radius: 50% 50% 50% 10px;
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 12%, var(--fx-surface, #fff));
}
.fx-cov__lines {
  position: absolute;
  left: 16px;
  right: 16px;
  top: 100px;
  height: 22px;
  background: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--fx-ink, #16181d) 26%, transparent) 0 2px, transparent 2px 11px);
}
.fx-cov__tag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent);
  font-size: 11px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 64%, transparent);
}
.fx-cov__title {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 12px;
  font-size: 15px;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fx-cov__nav {
  display: flex;
  align-items: center;
  gap: 16px;
}
.fx-cov__arrow {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 50%;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  cursor: pointer;
}
.fx-cov__arrow:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.fx-cov__arrow:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
.fx-cov__page {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 62%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .fx-cov__card {
    transition: none;
  }
}
</style>
`;export{e as default};