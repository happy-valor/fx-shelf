var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 边框从哪个角开始点亮，沿顺时针生长 */
    startCorner?: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left'
    /** 从角点长满整圈边框的毫秒数 */
    duration?: number
    /** 渐变沿边框转过的色相角度，0 表示保持单色强调色 */
    hueSpread?: number
    /** 点亮边框的宽度，单位 px，超过圆角半径时按半径限制 */
    thickness?: number
  }>(),
  { startCorner: 'top-left', duration: 420, hueSpread: 120, thickness: 2 },
)

const RADIUS = 14
const SEGMENTS = 24
let seq = 0
const uid = \`fx-gb-\${++seq}\`

const root = ref<HTMLElement>()
const box = ref({ w: 0, h: 0 })
let ro: ResizeObserver | undefined

const geo = computed(() => {
  const { w, h } = box.value
  if (w < 8 || h < 8) return null
  // 厚度压到圆角半径和卡片半宽以内，避免描边在圆角处叠出变形
  const t = Math.min(Math.max(props.thickness, 1), RADIUS, Math.min(w, h) / 2 - 1)
  const inset = t / 2
  const r = Math.min(RADIUS - inset, (w - 2 * inset) / 2, (h - 2 * inset) / 2)
  const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset
  const k = r * Math.SQRT1_2
  // 每个角：顺行入口切点 e → 弧 → 出口切点 x；s 是弧中点相对圆心的方向
  const cs = [
    { cx: x0 + r, cy: y0 + r, e: [x0, y0 + r], x: [x0 + r, y0], s: [-1, -1] },
    { cx: x1 - r, cy: y0 + r, e: [x1 - r, y0], x: [x1, y0 + r], s: [1, -1] },
    { cx: x1 - r, cy: y1 - r, e: [x1, y1 - r], x: [x1 - r, y1], s: [1, 1] },
    { cx: x0 + r, cy: y1 - r, e: [x0 + r, y1], x: [x0, y1 - r], s: [-1, 1] },
  ]
  const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left'] as const
  const i = Math.max(0, corners.indexOf(props.startCorner))
  const c = cs[i]
  const p = (v: number[]) => \`\${v[0]} \${v[1]}\`
  const mid = [c.cx + c.s[0] * k, c.cy + c.s[1] * k]
  let d = \`M\${p(mid)} A\${r} \${r} 0 0 1 \${p(c.x)}\`
  for (let j = 1; j < 4; j++) {
    const n = cs[(i + j) % 4]
    d += \` L\${p(n.e)} A\${r} \${r} 0 0 1 \${p(n.x)}\`
  }
  d += \` L\${p(c.e)} A\${r} \${r} 0 0 1 \${p(mid)} Z\`
  return { d, t }
})

// pathLength=100 把周长归一，分段只靠 dasharray 取弧段，色相随参数转过 hueSpread，尾段与线条色融合
const segments = computed(() => {
  const out = []
  for (let i = 0; i < SEGMENTS; i++) {
    const u = (i + 0.5) / SEGMENTS
    const hue = Math.round(u * props.hueSpread)
    const toLine = Math.max(0, Math.round(((u - 0.7) / 0.3) * 100))
    out.push({
      i,
      dash: \`0 \${(i * 100) / SEGMENTS} \${100 / SEGMENTS} \${100 - ((i + 1) * 100) / SEGMENTS}\`,
      stroke: \`color-mix(in oklab, oklch(from var(--fx-accent, #e5482d) l c calc(h + \${hue})) \${100 - toLine}%, var(--fx-line, #d9dce1))\`,
    })
  }
  return out
})

onMounted(() => {
  const el = root.value
  if (!el) return
  const snap = () => {
    box.value = { w: el.offsetWidth, h: el.offsetHeight }
  }
  snap()
  ro = new ResizeObserver(snap)
  ro.observe(el)
})

onBeforeUnmount(() => ro?.disconnect())
<\/script>

<template>
  <div
    ref="root"
    class="fx-gb"
    :style="{ '--fx-gb-dur': duration, '--fx-gb-radius': \`\${RADIUS}px\` }"
  >
    <slot />
    <svg v-if="geo" class="fx-gb__ring" :width="box.w" :height="box.h" aria-hidden="true">
      <defs>
        <mask :id="\`\${uid}-m\`">
          <!-- 遮罩描边按 pathLength 归一后做 dash 生长，过渡打断时从当前进度连续反向 -->
          <path
            class="fx-gb__reveal"
            :d="geo.d"
            pathLength="100"
            fill="none"
            stroke="white"
            :stroke-width="geo.t + 2"
          />
        </mask>
      </defs>
      <g :mask="\`url(#\${uid}-m)\`">
        <path
          v-for="s in segments"
          :key="s.i"
          :d="geo.d"
          pathLength="100"
          fill="none"
          :stroke="s.stroke"
          :stroke-width="geo.t"
          :stroke-dasharray="s.dash"
        />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.fx-gb {
  position: relative;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: var(--fx-gb-radius, 14px);
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
}
.fx-gb__ring {
  position: absolute;
  inset: 0;
  display: block;
  overflow: visible;
  pointer-events: none;
}
.fx-gb__reveal {
  stroke-dasharray: 100 100;
  stroke-dashoffset: 100;
  /* 离开：从当前进度沿原路收回，0.7 倍时长、ease-in 收尾 */
  transition: stroke-dashoffset calc(var(--fx-gb-dur, 420) * 0.7ms) cubic-bezier(0.4, 0, 1, 1);
}
.fx-gb:hover .fx-gb__reveal {
  stroke-dashoffset: 0;
  transition-duration: calc(var(--fx-gb-dur, 420) * 1ms);
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-gb__reveal {
    transition: none;
  }
}
</style>
`;export{e as default};