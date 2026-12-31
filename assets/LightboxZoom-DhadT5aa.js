var e=`<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 缩略图放大到中央、中央缩回缩略图的主动画时长，单位毫秒 */
    duration?: number
    /** 灯箱打开后，图片距离舞台边缘的最小留白 */
    padding?: number
    /** 背景遮罩压暗程度，0 到 1 */
    backdropOpacity?: number
    /** 点击遮罩是否关闭灯箱 */
    closeOnBackdrop?: boolean
  }>(),
  { duration: 420, padding: 48, backdropOpacity: 0.72, closeOnBackdrop: true },
)

type Rect = { x: number; y: number; w: number; h: number }

// 图形比例固定 4:3，缩略图与放大层同比例，FLIP 全程只有等比 scale，不会拉伸
const AR = 4 / 3

const rootEl = ref<HTMLDivElement>()
const thumbEl = ref<HTMLButtonElement>()
const picEl = ref<HTMLSpanElement>()
const zoomEl = ref<HTMLDivElement>()
const closeEl = ref<HTMLButtonElement>()

const phase = ref<'closed' | 'opening' | 'open' | 'closing'>('closed')
const box = ref<Rect>({ x: 0, y: 0, w: 0, h: 0 })
const shown = ref(false)
const settled = ref(false)
const backdropDur = ref(0)

let timers: number[] = []
let lastPicRect: Rect = { x: 0, y: 0, w: 0, h: 0 }

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
function later(ms: number, fn: () => void) {
  timers.push(window.setTimeout(fn, ms))
}
function clearTimers() {
  timers.forEach(clearTimeout)
  timers = []
}

// 遮罩只盖组件自己的容器，坐标全部换算成相对容器左上角，不依赖视口定位
function picRectRel(): Rect {
  const rootR = rootEl.value!.getBoundingClientRect()
  const p = picEl.value!.getBoundingClientRect()
  return { x: p.left - rootR.left, y: p.top - rootR.top, w: p.width, h: p.height }
}

function centerBox(): Rect {
  const s = rootEl.value!.getBoundingClientRect()
  // padding 超过短边 20% 会挤没图片，先钳制
  const p = Math.min(props.padding, Math.min(s.width, s.height) * 0.2)
  const w = Math.max(Math.min(s.width - p * 2, (s.height - p * 2) * AR), 40)
  return { x: (s.width - w) / 2, y: (s.height - w / AR) / 2, w, h: w / AR }
}

const flipTo = (src: Rect) => {
  const b = box.value
  return \`translate(\${src.x - b.x}px, \${src.y - b.y}px) scale(\${src.w / b.w})\`
}

async function open() {
  if (phase.value !== 'closed') return
  const thumb = thumbEl.value, pic = picEl.value
  if (!thumb || !pic) return
  const r = pic.getBoundingClientRect()
  if (r.top < 0 || r.bottom > window.innerHeight) thumb.scrollIntoView({ block: 'nearest' })
  lastPicRect = picRectRel()
  box.value = centerBox()
  phase.value = 'opening'
  backdropDur.value = reduced() ? 0 : 240
  await nextTick()
  const z = zoomEl.value
  if (!z) return
  const dur = reduced() ? 0 : props.duration
  z.style.transition = 'none'
  z.style.transform = flipTo(lastPicRect)
  void z.offsetWidth
  z.style.transition = \`transform \${dur}ms cubic-bezier(0.22, 1, 0.36, 1)\`
  z.style.transform = 'none'
  shown.value = true
  closeEl.value?.focus({ preventScroll: true })
  later(dur, () => {
    phase.value = 'open'
    settled.value = true
  })
}

function beginClose() {
  if (phase.value !== 'open') return
  phase.value = 'closing'
  settled.value = false
  backdropDur.value = reduced() ? 0 : Math.round(props.duration * 0.6)
  shown.value = false
  const z = zoomEl.value
  if (!z) return
  const s = rootEl.value!.getBoundingClientRect()
  let t = picRectRel()
  // 缩略图已滚出容器时回到最后一次可见位置的最近边缘，不强制滚动
  if (t.x + t.w < 0 || t.x > s.width || t.y + t.h < 0 || t.y > s.height) {
    const l = lastPicRect
    t = {
      x: Math.min(Math.max(l.x, 0), s.width - l.w),
      y: Math.min(Math.max(l.y, 0), s.height - l.h),
      w: l.w,
      h: l.h,
    }
  } else {
    lastPicRect = t
  }
  const dur = reduced() ? 0 : Math.round(props.duration * 0.85)
  z.style.transition = \`transform \${dur}ms cubic-bezier(0.4, 0, 1, 1)\`
  z.style.transform = flipTo(t)
  later(dur, () => {
    phase.value = 'closed'
    thumbEl.value?.focus({ preventScroll: true })
  })
}

const onKey = (e: KeyboardEvent) => e.key === 'Escape' && beginClose()

function onResize() {
  if (phase.value !== 'open') return
  lastPicRect = picRectRel()
  const z = zoomEl.value
  if (z && !reduced()) {
    z.style.transition =
      'left 180ms ease-out, top 180ms ease-out, width 180ms ease-out, height 180ms ease-out'
    later(240, () => {
      if (zoomEl.value) zoomEl.value.style.transition = ''
    })
  }
  box.value = centerBox()
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  clearTimers()
  window.removeEventListener('resize', onResize)
  document.removeEventListener('keydown', onKey)
})
<\/script>

<template>
  <div ref="rootEl" class="fx-lbz">
    <button ref="thumbEl" type="button" class="fx-lbz__thumb" :class="{ 'is-hidden': phase !== 'closed' }" @click="open">
      <span ref="picEl" class="fx-lbz__pic"><span class="fx-lbz__tag"></span></span>
      <span class="fx-lbz__hint">点击放大</span>
    </button>

    <div v-if="phase !== 'closed'" class="fx-lbz__backdrop" :style="{ opacity: shown ? backdropOpacity : 0, transitionDuration: \`\${backdropDur}ms\` }" @click="closeOnBackdrop && beginClose()"></div>

    <div v-if="phase !== 'closed'" ref="zoomEl" class="fx-lbz__zoom" :style="{ left: \`\${box.x}px\`, top: \`\${box.y}px\`, width: \`\${box.w}px\`, height: \`\${box.h}px\` }">
      <span class="fx-lbz__pic fx-lbz__pic--full"><span class="fx-lbz__tag"></span></span>
      <button ref="closeEl" type="button" class="fx-lbz__close" :class="{ 'is-on': settled }" :style="{ transitionDuration: \`\${Math.round(duration * 0.35)}ms\`, transitionDelay: settled ? '120ms' : '0ms' }" aria-label="关闭" @click="beginClose">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.fx-lbz { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; width: min(320px, 100%); height: min(300px, 100%); }
.fx-lbz__thumb { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 0; border: 0; background: none; font: inherit; cursor: pointer; transition: opacity 0.15s ease-out; }
.fx-lbz__thumb.is-hidden { opacity: 0; }
.fx-lbz__thumb:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 3px; border-radius: 10px; }
.fx-lbz__pic { position: relative; display: block; width: 132px; aspect-ratio: 4 / 3; border: 1px solid var(--fx-line, #d9dce1); border-radius: 10px; background: linear-gradient(135deg, transparent 42%, color-mix(in srgb, var(--fx-ink, #16181d) 8%, transparent) 42% 54%, transparent 54%), repeating-linear-gradient(135deg, transparent 0 6px, color-mix(in srgb, var(--fx-line, #d9dce1) 85%, transparent) 6px 7.5px), var(--fx-surface, #fff); }
.fx-lbz__thumb:hover .fx-lbz__pic { border-color: color-mix(in srgb, var(--fx-accent, #e5482d) 45%, var(--fx-line, #d9dce1)); }
.fx-lbz__tag { position: absolute; left: 12%; bottom: 12%; width: 26%; height: 14%; border-radius: 4px; background: color-mix(in srgb, var(--fx-accent, #e5482d) 92%, var(--fx-ink, #16181d)); }
.fx-lbz__hint { font-size: 12px; color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent); }
.fx-lbz__backdrop { position: absolute; inset: 0; z-index: 1; border-radius: 12px; background: color-mix(in srgb, var(--fx-ink, #16181d) 82%, var(--fx-surface, #fff)); transition-property: opacity; transition-timing-function: ease-out; }
.fx-lbz__zoom { position: absolute; z-index: 2; box-sizing: border-box; transform-origin: top left; will-change: transform; }
.fx-lbz__pic--full { width: 100%; height: 100%; box-shadow: 0 12px 32px rgb(0 0 0 / 0.28); }
.fx-lbz__close { position: absolute; top: 8px; right: 8px; display: grid; place-items: center; width: 32px; height: 32px; border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px; background: var(--fx-surface, #fff); color: var(--fx-ink, #16181d); cursor: pointer; transform: scale(0.8); opacity: 0; transition-property: transform, opacity; transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
.fx-lbz__close.is-on { transform: scale(1); opacity: 1; }
.fx-lbz__close:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 6%, var(--fx-surface, #fff)); }
.fx-lbz__close:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .fx-lbz__thumb, .fx-lbz__backdrop, .fx-lbz__close { transition: none; }
  .fx-lbz__close { transform: none; }
}
</style>
`;export{e as default};