var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 整体视差速度倍率，越大前景与背景位移差越明显 */
    speed?: number
    /** 前景层最大相对位移，单位 px；中景和背景按比例减少 */
    amplitude?: number
    /** 每帧向目标位置靠拢的比例，范围 0.01 到 1；越小越滞后 */
    smooth?: number
    /** 向下滚动时各层移动方向 */
    direction?: 'up' | 'down'
  }>(),
  { speed: 1, amplitude: 80, smooth: 0.12, direction: 'up' },
)

const root = ref<HTMLDivElement>()
const bgEl = ref<HTMLDivElement>()
const midEl = ref<HTMLDivElement>()
const fgEl = ref<HTMLDivElement>()

// 深度系数固定：前景吃满 amplitude，中景、背景按比例衰减
const DEPTHS = [0.2, 0.5, 1]
let layers: HTMLElement[] = []
let current = [0, 0, 0]
let maxScroll = 0
let raf = 0
let visible = false
let io: IntersectionObserver | null = null
let reduced: MediaQueryList | null = null

function measure() {
  const el = root.value
  if (el) maxScroll = el.scrollHeight - el.clientHeight
}

function tick() {
  raf = 0
  const el = root.value
  if (!el || !visible) return
  // 组件刚进入视口下方时 progress 约为 -1，居中约为 0，离开上方约为 1；
  // 按组件自身滚动量换算，容器比视口矮也不会让位移突变
  const progress = maxScroll > 0 ? (el.scrollTop - maxScroll / 2) / (maxScroll / 2) : 0
  // smooth 传 0 时按 0.01 处理，否则目标永远追不上
  const k = Math.min(1, Math.max(0.01, props.smooth))
  const sign = props.direction === 'up' ? -1 : 1
  let settled = true
  for (let i = 0; i < layers.length; i++) {
    const target = progress * props.amplitude * props.speed * sign * DEPTHS[i]!
    const d = target - current[i]!
    if (Math.abs(d) > 0.1) settled = false
    current[i]! = settled ? target : current[i]! + d * k
    // 只改 transform，合成层内移动，不触发重排
    layers[i]!.style.transform = \`translate3d(0, \${current[i]!.toFixed(2)}px, 0)\`
  }
  // 收敛后停下，不空转；停止滚动后各层停在当前位置，不回弹
  if (!settled) raf = requestAnimationFrame(tick)
}

function kick() {
  if (!raf && visible && !reduced?.matches) raf = requestAnimationFrame(tick)
}

onMounted(() => {
  const el = root.value!
  layers = [bgEl.value!, midEl.value!, fgEl.value!]
  measure()
  // 起始停在滚动区间中点，对应组件居中于视口（progress 0），
  // 于是未滚动时三层就是画好的静态错位，上下两个方向都还有余量
  el.scrollTop = maxScroll / 2
  el.addEventListener('scroll', kick)
  // 不在视口内时暂停逐帧，回到视口后从当前滚动位置继续
  io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting)
    if (visible) kick()
  })
  io.observe(el)
  visible = true
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  // 从「减弱动态」切回正常时按当前滚动位置继续，不跳变
  reduced.addEventListener('change', kick)
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  io?.disconnect()
  io = null
  reduced?.removeEventListener('change', kick)
  window.removeEventListener('resize', measure)
  root.value?.removeEventListener('scroll', kick)
})
<\/script>

<template>
  <div ref="root" class="fx-pl" tabindex="0" aria-label="视差滚动场景：远山、楼群与近处山坡">
    <div class="fx-pl__stack">
      <div ref="bgEl" class="fx-pl__layer fx-pl__layer--bg" aria-hidden="true">
        <svg viewBox="0 0 800 520" preserveAspectRatio="none">
          <path
            d="M0 210 L80 168 L150 200 L240 154 L330 196 L410 170 L500 204 L590 164 L680 198 L760 158 L800 186 V520 H0 Z"
          />
          <g class="fx-pl__city">
            <rect x="120" y="210" width="22" height="44" />
            <rect x="148" y="198" width="14" height="56" />
            <rect x="168" y="216" width="26" height="38" />
            <rect x="470" y="206" width="18" height="48" />
            <rect x="494" y="218" width="28" height="36" />
            <rect x="528" y="200" width="12" height="54" />
          </g>
        </svg>
      </div>
      <div ref="midEl" class="fx-pl__layer fx-pl__layer--mid" aria-hidden="true">
        <svg viewBox="0 0 800 520" preserveAspectRatio="none">
          <!-- 一整条连续轮廓：左山脊—楼群—右山脊，楼之间有屋顶相接，不会散成竖条 -->
          <path
            d="M0 300 L70 268 L140 288 L210 260 L232 260 V206 H254 V238 H278 V166 H302 V136 H326 V176 H350 V220 H374 V188 H398 V242 H424 V210 H448 V262 L520 254 L600 276 L680 258 L800 284 V520 H0 Z"
          />
        </svg>
      </div>
      <div ref="fgEl" class="fx-pl__layer fx-pl__layer--fg" aria-hidden="true">
        <svg viewBox="0 0 800 520" preserveAspectRatio="none">
          <path d="M92 288 L140 258 L188 288 Z" />
          <path d="M642 300 L688 272 L734 300 Z" />
          <path
            d="M0 300 C100 272 190 296 290 316 C390 336 480 322 570 300 C660 278 730 286 800 278 V520 H0 Z"
          />
        </svg>
      </div>
      <div class="fx-pl__content">
        <slot />
      </div>
    </div>
    <div class="fx-pl__track" aria-hidden="true" />
  </div>
</template>

<style scoped>
.fx-pl {
  position: relative;
  width: min(560px, 100%);
  height: 280px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 7%, var(--fx-surface, #fff));
  scrollbar-width: none;
}
.fx-pl::-webkit-scrollbar {
  display: none;
}
.fx-pl:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: -2px;
}
.fx-pl__stack {
  position: sticky;
  top: 0;
  height: 100%;
}
/* 上下各留 120px 余量：层被 translate 到最大位移也不会露出缺口 */
.fx-pl__layer {
  position: absolute;
  top: -120px;
  bottom: -120px;
  left: 0;
  right: 0;
}
.fx-pl__layer svg {
  display: block;
  width: 100%;
  height: 100%;
  /* SVG 默认填黑，必须显式跟随 color，否则深浅色主题下都是一团黑 */
  fill: currentColor;
}
/* 远淡近深：用文字色在底色上的覆盖比例排层次，两个主题下顺序一致 */
.fx-pl__layer--bg {
  z-index: 1;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 14%, var(--fx-surface, #fff));
}
.fx-pl__layer--bg .fx-pl__city {
  color: color-mix(in srgb, var(--fx-ink, #16181d) 24%, var(--fx-surface, #fff));
}
.fx-pl__layer--mid {
  z-index: 2;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 38%, var(--fx-surface, #fff));
}
.fx-pl__layer--fg {
  z-index: 3;
  color: color-mix(in srgb, var(--fx-accent, #e5482d) 38%, var(--fx-ink, #16181d));
}
.fx-pl__content {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 12px;
  text-align: center;
  color: var(--fx-ink, #16181d);
  pointer-events: none;
}
.fx-pl__track {
  height: 240px;
}
</style>
`;export{e as default};