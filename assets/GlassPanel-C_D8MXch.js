var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 磨砂模糊半径，单位 px，0 关闭模糊 */
    blur?: number
    /** 反光从左下扫到右上的时长，单位 ms */
    sheenDuration?: number
    /** 反光带宽度占卡片短边的百分比 */
    sheenWidth?: number
    /** 背后几何图形相对卡片边缘的内缩距离，单位 px */
    patternDepth?: number
    /** 玻璃层不透明度，0 全透 1 实心 */
    surfaceTint?: number
  }>(),
  { blur: 14, sheenDuration: 900, sheenWidth: 26, patternDepth: 18, surfaceTint: 0.16 },
)

const root = ref<HTMLDivElement>()
const sheen = ref<HTMLSpanElement>()
const content = ref<HTMLDivElement>()
const hovering = ref(false)
const dense = ref(false)

let mql: MediaQueryList | null = null
let sweep: Animation | null = null
let pinFrame = 0
let observer: ResizeObserver | null = null

// 反光沿约 30 度方向走：cos30 取 0.87、sin30 取 0.5
const DX = 0.87
const DY = 0.5

function startSweep() {
  const el = sheen.value
  const card = root.value
  if (!el || !card) return
  cancelAnimationFrame(pinFrame)
  // 复用一个反光层：重进先清掉上次离开时钉住的行内样式，不叠加多层
  el.style.cssText = ''
  sweep?.cancel()
  const r = card.getBoundingClientRect()
  const band = (Math.min(r.width, r.height) * props.sheenWidth) / 100
  // 行程 = 卡片在扫过方向上的投影 + 两端各多走半个带宽，保证从外侧进、外侧出
  const span = r.width * DX + r.height * DY + band
  el.style.width = \`\${band}px\`
  // 带子转 30 度后要比卡片对角线还长才不露短边
  el.style.height = \`\${Math.hypot(r.width, r.height) + band}px\`
  sweep = el.animate(
    [
      {
        opacity: 0,
        transform: \`translate(calc(-50% - \${(span * DX) / 2}px), calc(-50% + \${(span * DY) / 2}px)) rotate(-30deg)\`,
      },
      { opacity: 0.9, offset: 0.15 },
      { opacity: 0.9, offset: 0.85 },
      {
        opacity: 0,
        transform: \`translate(calc(-50% + \${(span * DX) / 2}px), calc(-50% - \${(span * DY) / 2}px)) rotate(-30deg)\`,
      },
    ],
    { duration: props.sheenDuration, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
  )
}

function endSweep() {
  const el = sheen.value
  // 扫完的反光本来就停在 opacity 0；中途离开把带子钉在当前位，只淡出，不跳回起点
  if (!el || !sweep || sweep.playState !== 'running') return
  const t = getComputedStyle(el).transform
  const o = getComputedStyle(el).opacity
  sweep.cancel()
  sweep = null
  el.style.transition = 'none'
  el.style.transform = t
  el.style.opacity = o
  pinFrame = requestAnimationFrame(() => {
    el.style.transition = 'opacity 180ms ease-out'
    el.style.opacity = '0'
  })
}

function onEnter(e: PointerEvent) {
  // 触屏没有稳定 hover；JS 驱动的动画也要判减弱动态，都不进悬停态
  if (e.pointerType === 'touch' || mql?.matches) return
  hovering.value = true
  startSweep()
}

function onLeave() {
  hovering.value = false
  endSweep()
}

onMounted(() => {
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  const el = content.value
  if (!el) return
  observer = new ResizeObserver(() => {
    // 内容超过约五行正文时图形几乎全压在文字底下，压暗保住可读性
    dense.value = el.offsetHeight > 180
  })
  observer.observe(el)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  sweep?.cancel()
  cancelAnimationFrame(pinFrame)
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-glass"
    :class="{ 'fx-glass--hover': hovering, 'fx-glass--dense': dense }"
    :style="{
      '--fx-glass-blur': \`\${blur}px\`,
      '--fx-glass-tint': \`\${surfaceTint}\`,
      '--fx-glass-depth': \`\${patternDepth}px\`,
    }"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
  >
    <span class="fx-glass__pattern" aria-hidden="true">
      <span class="fx-glass__circle"></span>
      <span class="fx-glass__rect"></span>
      <span class="fx-glass__lines"></span>
    </span>
    <span class="fx-glass__tint" aria-hidden="true"></span>
    <span ref="sheen" class="fx-glass__sheen" aria-hidden="true"></span>
    <div ref="content" class="fx-glass__content"><slot /></div>
  </div>
</template>

<style scoped>
.fx-glass {
  position: relative;
  overflow: hidden;
  border: 1px solid rgb(from var(--fx-line, #d9dce1) r g b / 0.55);
  border-radius: 16px;
  color: var(--fx-ink, #16181d);
  transition: border-color 240ms ease-out;
}
.fx-glass--hover {
  border-color: rgb(from var(--fx-line, #d9dce1) r g b / 1);
}

/* 几何图形整体内缩 patternDepth，被磨砂层过滤才有前后层次 */
.fx-glass__pattern {
  position: absolute;
  inset: var(--fx-glass-depth, 18px);
  pointer-events: none;
  opacity: 0.45;
  transition: opacity 240ms ease-out;
}
.fx-glass--dense .fx-glass__pattern {
  opacity: 0.18;
}
.fx-glass__circle {
  position: absolute;
  left: 4%;
  top: 8%;
  height: 76%;
  aspect-ratio: 1;
  border-radius: 50%;
  /* 取文字色与底色的中间调：纯文字色调淡在深色主题会沉进背景里看不见 */
  background: color-mix(in srgb, var(--fx-ink, #16181d) 55%, var(--fx-surface, #fff));
}
.fx-glass__rect {
  position: absolute;
  right: 2%;
  bottom: 4%;
  height: 54%;
  aspect-ratio: 4 / 3;
  clip-path: polygon(18% 0, 100% 0, 82% 100%, 0 100%);
  background: color-mix(in srgb, var(--fx-ink, #16181d) 40%, var(--fx-surface, #fff));
}
.fx-glass__lines {
  position: absolute;
  right: 12%;
  top: 10%;
  width: 32%;
  height: 52%;
  background: repeating-linear-gradient(
    -30deg,
    color-mix(in srgb, var(--fx-ink, #16181d) 70%, var(--fx-surface, #fff)) 0 1px,
    transparent 1px 14px
  );
}

.fx-glass__tint {
  position: absolute;
  inset: 0;
  background: rgb(from var(--fx-surface, #fff) r g b / var(--fx-glass-tint, 0.16));
  backdrop-filter: blur(var(--fx-glass-blur, 14px));
  -webkit-backdrop-filter: blur(var(--fx-glass-blur, 14px));
  transition:
    backdrop-filter 240ms ease-out,
    background 240ms ease-out;
}
.fx-glass--hover .fx-glass__tint {
  backdrop-filter: blur(calc(var(--fx-glass-blur, 14px) * 0.8));
  background: rgb(from var(--fx-surface, #fff) r g b / calc(var(--fx-glass-tint, 0.16) + 0.1));
}

.fx-glass__sheen {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 26%;
  height: 160%;
  opacity: 0;
  pointer-events: none;
  /* 高光芯是底色的亮面，后面拖一条文字色的暗边：浅玻璃上只有带反差才看得见斜带扫过 */
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgb(from var(--fx-surface, #fff) r g b / 0.9) 42%,
    rgb(from var(--fx-surface, #fff) r g b / 0.5) 55%,
    rgb(from var(--fx-ink, #16181d) r g b / 0.16) 68%,
    transparent 100%
  );
}

.fx-glass__content {
  position: relative;
  padding: 16px 20px;
}

/* 不支持 backdrop-filter 时糊形不糊层：图形自己模糊，底色提浓保住半透明感 */
@supports not ((backdrop-filter: blur(2px)) or (-webkit-backdrop-filter: blur(2px))) {
  .fx-glass__pattern {
    filter: blur(var(--fx-glass-blur, 14px));
  }
  .fx-glass__tint {
    background: rgb(from var(--fx-surface, #fff) r g b / max(var(--fx-glass-tint, 0.16), 0.6));
  }
}

@media (prefers-reduced-motion: reduce) {
  .fx-glass,
  .fx-glass__tint,
  .fx-glass__pattern {
    transition: none;
  }
}
</style>
`;export{e as default};