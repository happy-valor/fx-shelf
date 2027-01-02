var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 单个波纹的影响半径，单位 px */
    radius?: number
    /** 切片被推开的最大距离，单位 px */
    strength?: number
    /** 保留的拖尾扰动源数量，越大越黏 */
    trail?: number
    /** 单个波纹从生成到消散的毫秒数 */
    duration?: number
  }>(),
  { radius: 90, strength: 18, trail: 6, duration: 520 },
)

const root = ref<HTMLDivElement>()
const reflectEl = ref<HTMLDivElement>()
const size = ref({ w: 420, h: 240 })
// 极小尺寸时切片过密会互相重叠出抖动，自动降到 8 片
const sliceCount = computed(() => (size.value.w < 200 ? 8 : 24))
const step = computed(() => size.value.w / sliceCount.value)

const sliceEls: HTMLElement[] = []
const bindSlice = (i: number) => (el: unknown) => { if (el) sliceEls[i] = el as HTMLElement }

type Source = { x: number; y: number; ux: number; uy: number; sp: number; t0: number }
let sources: Source[] = []
let frame = 0, reduced = false, inside = false, hasMove = false, hasLast = false
// 采样按事件存、扰动源按帧生成：一帧内多次 pointermove 只留最后一个
let mx = 0, my = 0, px = 0, py = 0, sp = 0, ux = 0, uy = 1, angle = 90
let lastX = 0, lastY = 0, lastMove = 0

function sample(x: number, y: number) {
  // sp 归一到 0~1：相邻采样走满 60px 计满，越快振幅越大、反光拉得越长
  if (hasLast) {
    const dx = x - lastX, dy = y - lastY, dist = Math.hypot(dx, dy)
    if (dist > 0.5) {
      ux = dx / dist
      uy = dy / dist
      angle = (Math.atan2(uy, ux) * 180) / Math.PI
    }
    sp = Math.min(dist / 60, 1)
  }
  mx = x, my = y, lastX = x, lastY = y, hasMove = true, hasLast = true
  lastMove = performance.now()
  loop()
}

const loop = () => { if (!frame) frame = requestAnimationFrame(tick) }

function tick() {
  frame = 0
  const now = performance.now()
  if (!reduced && hasMove) {
    sources.push({ x: mx, y: my, ux, uy, sp, t0: now })
    if (sources.length > props.trail) sources.shift()
  }
  hasMove = false
  sources = sources.filter((s) => now - s.t0 < props.duration)

  const h = size.value.h
  const st = step.value
  if (!reduced) {
    for (let i = 0; i < sliceCount.value; i++) {
      const el = sliceEls[i]
      if (!el) continue
      const cx = i * st + st / 2
      let tx = 0, ty = 0, bulge = 0
      for (const s of sources) {
        const p = (now - s.t0) / props.duration
        const cr = props.radius * 1.6 * p
        const d = Math.hypot(cx - s.x, h / 2 - s.y)
        if (d >= cr) continue
        const fall = (1 - d / cr) ** 2
        // 振幅沿生命周期指数衰减；沿速度方向推开、垂直方向 0.35 倍，多个源叠加
        const a = props.strength * (0.55 + s.sp * 0.45) * fall * Math.exp(-2.4 * p)
        tx += s.ux * a - s.uy * a * 0.35
        ty += s.uy * a + s.ux * a * 0.35
        bulge += fall * (0.55 + s.sp * 0.45)
      }
      el.style.transform = \`translate3d(\${tx.toFixed(1)}px, \${ty.toFixed(1)}px, 0) scaleY(\${(1 + 0.08 * Math.min(1, bulge)).toFixed(3)})\`
    }
  }

  const r = reflectEl.value
  if (r) {
    const fresh = now - lastMove < 250
    r.style.transform = \`translate(\${(px - 70).toFixed(1)}px, \${(py - 35).toFixed(1)}px) rotate(\${angle.toFixed(1)}deg) scaleX(\${(reduced ? 1 : 1 + sp * 1.4).toFixed(3)})\`
    r.style.opacity = inside ? String(reduced ? (fresh ? 0.08 : 0) : fresh ? 0.16 : 0) : '0'
  }

  if (sources.length || (inside && now - lastMove < 300)) loop()
}

function enter(x: number, y: number) {
  inside = true
  hasLast = false
  // 回弹靠 CSS 弹簧曲线，重新进来时摘掉，逐帧写 transform 才不被过渡拖慢
  root.value?.classList.remove('fx-liquid--settle')
  px = x, py = y, lastMove = performance.now()
  loop()
}

function leave() {
  inside = false, sources = [], hasMove = false, hasLast = false
  root.value?.classList.add('fx-liquid--settle')
  for (const el of sliceEls) if (el) el.style.transform = ''
  if (reflectEl.value) reflectEl.value.style.opacity = '0'
}

function local(e: { clientX: number; clientY: number }) {
  const rect = root.value!.getBoundingClientRect()
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

// 触屏走 touch*（pointermove 在触屏上会被浏览器合成得不连续）
const onEnter = (e: PointerEvent) => { if (e.pointerType !== 'touch') { const p = local(e); enter(p.x, p.y) } }
const onMove = (e: PointerEvent) => { if (e.pointerType !== 'touch') { const p = local(e); sample(p.x, p.y) } }
const onTouchStart = (e: TouchEvent) => { const p = local(e.touches[0]!); enter(p.x, p.y) }
const onTouchMove = (e: TouchEvent) => { const p = local(e.touches[0]!); sample(p.x, p.y) }

let ro: ResizeObserver | undefined

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = root.value!
  size.value = { w: el.clientWidth, h: el.clientHeight }
  ro = new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight
    if (w === size.value.w && h === size.value.h) return
    // 已有扰动源按新尺寸比例迁移，尺寸变了波纹不至于错位
    for (const s of sources) {
      s.x *= w / size.value.w
      s.y *= h / size.value.h
    }
    size.value = { w, h }
  })
  ro.observe(el)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  ro?.disconnect()
})
<\/script>

<template>
  <div
    ref="root" class="fx-liquid" role="img" aria-label="玻璃瓶海报"
    @pointerenter="onEnter" @pointermove="onMove" @pointerleave="leave"
    @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="leave"
  >
    <!-- 切片只改 transform，不动布局尺寸，避免页面抖动；每片多 1px 让相邻重叠 -->
    <div
      v-for="i in sliceCount" :key="i" :ref="bindSlice(i - 1)" aria-hidden="true"
      class="fx-liquid__slice"
      :style="{ left: \`\${(i - 1) * step}px\`, width: \`\${step + 1}px\` }"
    >
      <div class="fx-liquid__art" :style="{ width: \`\${size.w}px\`, left: \`\${-(i - 1) * step}px\` }">
        <div class="fx-liquid__bottle">
          <div class="fx-liquid__cap"></div>
          <div class="fx-liquid__body"><div class="fx-liquid__liquid"></div></div>
        </div>
      </div>
    </div>
    <div ref="reflectEl" class="fx-liquid__reflect" aria-hidden="true"></div>
  </div>
</template>

<style scoped>
.fx-liquid {
  position: relative;
  width: 100%;
  height: 240px;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 12px;
  background: var(--fx-surface, #fff);
}
.fx-liquid__slice {
  position: absolute;
  top: 0;
  height: 100%;
  overflow: hidden;
  will-change: transform;
}
/* 只有离开后才挂弹簧过渡；波纹进行中逐帧写 transform，过渡会把它拖糊 */
.fx-liquid--settle .fx-liquid__slice {
  transition: transform 0.42s cubic-bezier(0.22, 1.2, 0.36, 1);
}
.fx-liquid__art {
  position: absolute;
  top: 0;
  height: 100%;
  /* 底部横向线条是静态水纹，提示这块图片可交互 */
  background:
    repeating-linear-gradient(180deg, color-mix(in srgb, var(--fx-ink, #16181d) 10%, transparent) 0 1px, transparent 1px 16px) left bottom / 100% 46% no-repeat,
    linear-gradient(165deg, color-mix(in srgb, var(--fx-accent, #e5482d) 8%, var(--fx-surface, #fff)), var(--fx-surface, #fff) 55%);
}
.fx-liquid__bottle {
  position: absolute;
  bottom: 6%;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 30%;
  height: 72%;
}
.fx-liquid__cap {
  width: 36%;
  height: 12px;
  border-radius: 3px 3px 0 0;
  background: var(--fx-accent, #e5482d);
}
.fx-liquid__body {
  position: relative;
  flex: 1;
  width: 100%;
  border: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent);
  border-radius: 10px 10px 14px 14px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 7%, var(--fx-surface, #fff));
  overflow: hidden;
}
.fx-liquid__liquid {
  position: absolute;
  inset: auto 0 0 0;
  height: 44%;
  border-top: 1px solid color-mix(in srgb, var(--fx-ink, #16181d) 20%, transparent);
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 24%, var(--fx-surface, #fff));
}
.fx-liquid__reflect {
  position: absolute;
  top: 0;
  left: 0;
  width: 140px;
  height: 70px;
  border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-surface, #fff)), transparent);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease;
}
@media (prefers-reduced-motion: reduce) {
  /* 切片不再位移，只留低强度反光跟随 */
  .fx-liquid__slice {
    transition: none;
  }
}
</style>
`;export{e as default};