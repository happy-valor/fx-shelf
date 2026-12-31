var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 极光循环速度倍率，越大波动越快；0 或负数停住，各层回到默认中心 */
    speed?: number
    /** 极光幕层数，2～4 层，层数越多越厚重 */
    layers?: number
    /** 极光整体亮度和不透明度，控制背景是否抢过前景文字 */
    intensity?: number
    /** 从强调色向邻近色相偏移的幅度，0.22 即最外两层各偏约 40 度 */
    hueSpread?: number
    /** 光幕边缘柔和程度，越大越像雾状极光，越小越接近清晰光带 */
    softness?: number
  }>(),
  { speed: 1, layers: 3, intensity: 0.7, hueSpread: 0.22, softness: 0.6 },
)

const root = ref<HTMLDivElement>()
// 横移幅度要按容器实际像素换算，尺寸记在这里
const boxW = ref(0)
// 强调色和深色底明度太接近时自动压暗极光，见 syncColors
let alphaCap = 1

// 主周期 18 秒；i=0 是后层（更宽、更淡、更慢），最后一层是前层（更窄、更亮、更快）
const CYCLE = 18
const curtains = computed(() => {
  const n = Math.min(4, Math.max(2, Math.round(props.layers)))
  const spread = Math.min(1, Math.max(0, props.hueSpread)) * 360
  const blur = 4 + Math.min(1, Math.max(0, props.softness)) * 44
  const list: { width: string; color: string; alpha: number; period: number; phase: number; blur: number }[] = []
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0
    const hue = (t - 0.5) * spread
    list.push({
      width: \`\${120 - 55 * t}%\`,
      // 色相偏移不带 deg：相对颜色里 h 解析成纯数字，写成 40deg 会让整条 background 失效
      color: \`oklch(from var(--fx-accent, #e5482d) l c calc(h \${hue < 0 ? '-' : '+'} \${Math.abs(hue).toFixed(2)}))\`,
      alpha: 0.55 + 0.45 * t,
      period: CYCLE * (1.25 - 0.5 * t),
      // 层间相位错开 0.35 个周期，整片不会同步平移
      phase: i * 0.35 * Math.PI * 2,
      blur,
    })
  }
  return list
})

const layerEls: HTMLElement[] = []
function setLayer(i: number, el: unknown) {
  layerEls[i] = el as HTMLElement
}

// 累积相位秒数：暂停或减弱动态时冻结，恢复后从当前相位继续，不重置
let phase = 0
let raf = 0
let last = 0
let reduced = false
let ro: ResizeObserver | undefined
let mo: MutationObserver | undefined
let mq: MediaQueryList | undefined

function apply() {
  // 极窄容器里大范围模糊的光幕容易撞出硬边，480px 以下把位移收到 9%
  const amp = 0.12 * boxW.value * (boxW.value < 480 ? 0.75 : 1)
  const stopped = reduced || props.speed <= 0
  const inten = Math.min(1, Math.max(0, props.intensity)) * alphaCap
  const list = curtains.value
  for (let i = 0; i < list.length; i++) {
    const el = layerEls[i]
    const c = list[i]
    if (!el || !c) continue
    if (stopped) {
      // 停下时回到默认中心、默认相位、默认亮度
      el.style.transform = 'translate(-50%) scaleY(1)'
      el.style.opacity = \`\${(inten * c.alpha).toFixed(3)}\`
      continue
    }
    const sp = Math.min(3, props.speed)
    // 正弦平移自带两头慢中间快，等价于 ease-in-out 的往复
    const th = ((phase * sp) / c.period) * Math.PI * 2 + c.phase
    const x = Math.sin(th) * amp
    const sy = 1 + 0.08 * Math.sin(th * 0.8 + 0.7)
    el.style.transform = \`translate(-50%) translateX(\${x.toFixed(1)}px) scaleY(\${sy.toFixed(3)})\`
    el.style.opacity = \`\${(inten * c.alpha * (0.9 + 0.1 * Math.sin(th + 1.3))).toFixed(3)}\`
  }
}

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(0.05, (now - last) / 1000) // 后台标签页回来后不跳相位
  last = now
  if (reduced || props.speed <= 0) return
  phase += dt
  apply()
}

function parseHex(v: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(v.trim())
  if (!m) return null
  const n = parseInt(m[1]!, 16)
  if (m[1]!.length === 3) return [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// 底色与文字色谁深谁浅随主题反转（深色主题里 --fx-surface 才是深的），
// 极光底必须恒为深色，所以先用 getComputedStyle 读出变量再判定
function syncColors() {
  const el = root.value
  if (!el) return
  const cs = getComputedStyle(el)
  const ink = parseHex(cs.getPropertyValue('--fx-ink'))
  const surf = parseHex(cs.getPropertyValue('--fx-surface'))
  if (!ink || !surf) return
  const lum = (c: [number, number, number]) => {
    const s = c.map((v) => {
      const x = v / 255
      return x <= 0.04 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * s[0]! + 0.7152 * s[1]! + 0.0722 * s[2]!
  }
  const inkIsDark = lum(ink) <= lum(surf)
  const dark = inkIsDark ? ink : surf
  el.style.setProperty('--fx-aurora-dark', inkIsDark ? 'var(--fx-ink, #16181d)' : 'var(--fx-surface, #fff)')
  el.style.setProperty('--fx-aurora-light', inkIsDark ? 'var(--fx-surface, #fff)' : 'var(--fx-ink, #16181d)')
  const accent = parseHex(cs.getPropertyValue('--fx-accent'))
  const ratio = accent ? (Math.max(lum(accent), lum(dark)) + 0.05) / (Math.min(lum(accent), lum(dark)) + 0.05) : 99
  alphaCap = ratio < 1.6 ? 0.45 : 1
  apply()
}

function onMqChange(e: MediaQueryListEvent) {
  reduced = e.matches
  apply()
}

onMounted(() => {
  const el = root.value
  if (!el) return
  boxW.value = el.clientWidth
  ro = new ResizeObserver(() => {
    boxW.value = el.clientWidth
    apply()
  })
  ro.observe(el)
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onMqChange)
  // 主题切换改的是 html 的 data-theme，属性变了就重读 --fx-* 变量
  mo = new MutationObserver(syncColors)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
  syncColors()
  last = performance.now()
  raf = requestAnimationFrame(tick)
})

// 暂停或减弱动态状态下改参数也要立刻反映到画面
watch(
  () => [props.speed, props.layers, props.intensity, props.hueSpread, props.softness],
  () => nextTick(apply),
)
watch(curtains, () => nextTick(apply))

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  mo?.disconnect()
  mq?.removeEventListener('change', onMqChange)
})
<\/script>

<template>
  <div ref="root" class="fx-aurora">
    <div class="fx-aurora__base" aria-hidden="true"></div>
    <div
      v-for="(c, i) in curtains"
      :key="i"
      :ref="(el) => setLayer(i, el)"
      class="fx-aurora__layer"
      aria-hidden="true"
      :style="{ width: c.width, filter: \`blur(\${c.blur}px)\`, '--fx-aurora-color': c.color }"
    ></div>
    <div class="fx-aurora__veil" aria-hidden="true"></div>
    <div class="fx-aurora__content"><slot /></div>
  </div>
</template>

<style scoped>
.fx-aurora {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.fx-aurora__base {
  position: absolute;
  inset: 0;
  /* 主题底色与文字色混合：恒取两者里较深的做底，顶部掺一点浅色提亮 */
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--fx-aurora-light, var(--fx-surface, #fff)) 14%, var(--fx-aurora-dark, var(--fx-ink, #16181d))) 0%,
    var(--fx-aurora-dark, var(--fx-ink, #16181d)) 100%
  );
}
.fx-aurora__layer {
  position: absolute;
  left: 50%;
  /* 顶部探出容器 10%，露出的上缘就是极光最亮的一条，向下渐变到 55% 处透明化开 */
  top: -10%;
  height: 65%;
  transform-origin: 50% 0%;
  transform: translate(-50%);
  background: linear-gradient(180deg, var(--fx-aurora-color) 0%, var(--fx-aurora-color) 26%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent);
  /* screen 只在深色底上提亮，层与层交界处保持融合 */
  mix-blend-mode: screen;
  opacity: 0.5;
  will-change: transform, opacity;
}
.fx-aurora__veil {
  position: absolute;
  inset: 0;
  /* 中央文字可读性兜底：底色向透明的径向遮罩 */
  background: radial-gradient(
    120% 90% at 50% 58%,
    color-mix(in srgb, var(--fx-aurora-dark, var(--fx-ink, #16181d)) 42%, transparent) 0%,
    transparent 68%
  );
}
.fx-aurora__content {
  position: relative;
  display: grid;
  place-items: center;
  height: 100%;
  padding: 16px;
  color: var(--fx-aurora-light, var(--fx-surface, #fff));
  text-align: center;
}
</style>
`;export{e as default};