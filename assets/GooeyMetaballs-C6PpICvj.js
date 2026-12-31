var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 圆球数量，建议 3 到 8 个，数量越多融合越频繁 */
    count?: number
    /** 两个圆球中心距离小于该值时开始融合，单位 px */
    mergeDistance?: number
    /** 圆球跟随指针的缓动强度，越大越紧跟指针，越小越缓慢 */
    followEase?: number
    /** 断开和恢复时的回弹强度，0 为无弹性，1 为明显弹回 */
    bounceBack?: number
  }>(),
  { count: 5, mergeDistance: 96, followEase: 0.12, bounceBack: 0.6 },
)

interface Ball {
  x: number; y: number; vx: number; vy: number
  size: number; phase: number; safe: number; el: HTMLElement | null
}

const root = ref<HTMLDivElement>()
const balls = ref<Ball[]>([])
// 每对球上一次是否处在融合距离内，用来捕捉「拉开断开」那一帧补回弹冲量
const merged = new Set<number>()
let w = 0, h = 0, raf = 0, last = 0, elapsed = 0
let px = 0, py = 0, lastMove = -1e9
let reduced = false
let ro: ResizeObserver | undefined
let mq: MediaQueryList | undefined

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function layout() {
  const el = root.value
  if (!el) return
  w = el.clientWidth
  h = el.clientHeight
  const want = clamp(Math.round(props.count), 3, 8)
  // 每个球至少留 70px 活动宽度，窄容器里减可见数量，避免整块糊死
  const visible = Math.max(3, Math.min(want, Math.floor(w / 70)))
  // 直径 48～88；容器比球还小时整体缩小，保证球不会撑出容器
  const cap = Math.min(88, Math.max(28, Math.min(w, h) * 0.36))
  const floor = Math.min(48, cap)
  const prev = balls.value
  const list: Ball[] = []
  for (let i = 0; i < visible; i++) {
    const ang = (i / visible) * Math.PI * 2
    const old = prev[i]
    const R = Math.min(w, h) * 0.26
    list.push({
      x: old?.x ?? w / 2 + Math.cos(ang) * R, y: old?.y ?? h / 2 + Math.sin(ang) * R,
      vx: old?.vx ?? 0, vy: old?.vy ?? 0, el: old?.el ?? null,
      size: visible > 1 ? floor + ((cap - floor) * i) / (visible - 1) : cap,
      phase: ang,
      // 60～140px 的安全距离按序排开，绕指针一圈互不重叠
      safe: visible > 1 ? 60 + (i * 80) / (visible - 1) : 100,
    })
  }
  balls.value = list
  merged.clear()
  if (reduced) draw()
}

function setEl(i: number, el: unknown) {
  const b = balls.value[i]
  if (b) b.el = el as HTMLElement
}

// 默认环绕位置：中心外侧缓慢转圈
function home(b: Ball): [number, number] {
  const ang = b.phase + elapsed * 0.45
  const R = Math.min(w, h) * 0.26
  return [w / 2 + Math.cos(ang) * R, h / 2 + Math.sin(ang) * R]
}

function draw() {
  for (const b of balls.value) {
    if (!b.el) continue
    const [x, y] = reduced ? home(b) : [b.x, b.y]
    b.el.style.transform = \`translate(\${(x - b.size / 2).toFixed(1)}px, \${(y - b.size / 2).toFixed(1)}px)\`
  }
}

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(50, now - last) // 后台标签页回来不跳一大步
  last = now
  const step = dt / 16.7
  elapsed += dt / 1000
  const follow = clamp(props.followEase, 0.02, 0.5)
  // 多球同时重叠时限制最大融合距离，避免整块背景糊成不可读色块
  const md = clamp(props.mergeDistance, 40, 160)
  const bounce = clamp(props.bounceBack, 0, 1)
  // 弹簧模型的阻尼：回弹越强，速度保留越多，越过目标后往回弹
  const damp = Math.pow(1 - (0.34 - 0.26 * bounce), step)
  const active = now - lastMove < 400
  const list = balls.value
  for (let i = 0; i < list.length; i++) {
    const b = list[i]!
    let tx: number, ty: number, prox = 0.55
    if (active) {
      const ang = b.phase + elapsed * 0.45
      tx = px + Math.cos(ang) * b.safe
      ty = py + Math.sin(ang) * b.safe
      // 近处快远处慢：离指针越近牵引系数越大
      prox = clamp(1.7 - Math.hypot(b.x - px, b.y - py) / 220, 0.35, 1.7)
    } else {
      ;[tx, ty] = home(b)
    }
    tx = clamp(tx, b.size / 2, w - b.size / 2)
    ty = clamp(ty, b.size / 2, h - b.size / 2)
    b.vx += (tx - b.x) * follow * prox * step
    b.vy += (ty - b.y) * follow * prox * step
  }
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!, c = list[j]!
      const dx = c.x - a.x, dy = c.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const key = i * 10 + j
      if (d < md) {
        // 进入融合距离先轻微靠近，拉丝由此变粗
        const f = (1 - d / md) * 0.045 * step
        a.vx += (dx / d) * f; c.vx -= (dx / d) * f
        a.vy += (dy / d) * f; c.vy -= (dy / d) * f
        merged.add(key)
      } else if (merged.delete(key)) {
        // 恰好越过融合距离的断开帧：向两侧补一个 6～12px 量级的弹回冲量
        const imp = (0.8 + 1.6 * bounce) * step
        a.vx -= (dx / d) * imp; c.vx -= (dx / d) * imp
        a.vy -= (dy / d) * imp; c.vy -= (dy / d) * imp
      }
    }
  }
  for (const b of list) {
    b.vx *= damp
    b.vy *= damp
    // 快速甩动指针时限速，圆球不会瞬移
    const sp = Math.hypot(b.vx, b.vy)
    if (sp > 9) { b.vx = (b.vx / sp) * 9; b.vy = (b.vy / sp) * 9 }
    const r = b.size * 0.25
    b.x = clamp(b.x + b.vx * step, r, w - r)
    b.y = clamp(b.y + b.vy * step, r, h - r)
  }
  draw()
}

function onMove(e: PointerEvent) {
  if (reduced) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  px = e.clientX - r.left
  py = e.clientY - r.top
  lastMove = performance.now()
}

function start() {
  if (reduced) {
    cancelAnimationFrame(raf)
    raf = 0
    draw()
  } else if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
}

function onMq(e: MediaQueryListEvent) {
  reduced = e.matches
  start()
}

onMounted(() => {
  const el = root.value
  if (!el) return
  layout()
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMq)
  ro = new ResizeObserver(layout)
  ro.observe(el)
  start()
})

watch(() => props.count, layout)

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  mq?.removeEventListener('change', onMq)
})
<\/script>

<template>
  <div ref="root" class="fx-gm" @pointermove="onMove" @pointerleave="lastMove = -1e9">
    <svg class="fx-gm__defs" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="fx-gm-goo" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b" />
        <!-- 只把 alpha 拉成高对比：形状边缘变锐利，两球靠近时中间出现细颈 -->
        <feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 19 -8" />
      </filter>
    </svg>
    <div class="fx-gm__goo" aria-hidden="true">
      <span v-for="(b, i) in balls" :key="i" :ref="(el) => setEl(i, el)" class="fx-gm__ball"
        :style="{ width: \`\${b.size}px\`, height: \`\${b.size}px\` }"
      ></span>
    </div>
    <div class="fx-gm__veil" aria-hidden="true"></div>
    <div class="fx-gm__content"><slot /></div>
  </div>
</template>

<style scoped>
.fx-gm {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: linear-gradient(180deg, var(--fx-surface, #fff) 0%, color-mix(in srgb, var(--fx-line, #d9dce1) 30%, var(--fx-surface, #fff)) 100%);
}
.fx-gm__defs {
  position: absolute;
}
.fx-gm__goo {
  position: absolute;
  inset: 0;
  filter: url(#fx-gm-goo);
  /* 整体压到八成不透明，圆球保持半透明填充的观感 */
  opacity: 0.8;
}
.fx-gm__ball {
  position: absolute;
  left: 0;
  top: 0;
  border-radius: 50%;
  /* 高光在文字色与底色的方向上提亮，描边用线条色保证强调色对比低时也看得清 */
  background: radial-gradient(circle at 32% 30%, color-mix(in srgb, var(--fx-accent, #e5482d) 55%, var(--fx-surface, #fff)) 0%, var(--fx-accent, #e5482d) 60%, color-mix(in srgb, var(--fx-accent, #e5482d) 82%, var(--fx-ink, #16181d)) 100%);
  border: 1px solid color-mix(in srgb, var(--fx-line, #d9dce1) 60%, transparent);
  will-change: transform;
}
.fx-gm__veil {
  position: absolute;
  inset: 0;
  /* 前景文字可读性兜底：中心一层底色径向遮罩 */
  background: radial-gradient(110% 80% at 50% 50%, color-mix(in srgb, var(--fx-surface, #fff) 55%, transparent) 0%, transparent 70%);
}
.fx-gm__content {
  position: relative;
  display: grid;
  place-items: center;
  height: 100%;
  padding: 16px;
  color: var(--fx-ink, #16181d);
  text-align: center;
}
</style>
`;export{e as default};