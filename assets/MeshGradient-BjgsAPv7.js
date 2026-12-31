var e=`<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 一轮漂移秒数，0 表示静止 */
    speed?: number
    /** 渐变团数量，建议 1 到 6 */
    blobCount?: number
    /** 每团中心相对初始位置最大漂移百分比 */
    driftDistance?: number
    /** 强调色团从强调色转开的色相角度，0 表示只用强调色 */
    hueSpread?: number
    /** 渐变团整体可见度，0 到 1 */
    intensity?: number
  }>(),
  { speed: 18, blobCount: 4, driftDistance: 16, hueSpread: 24, intensity: 0.45 },
)

// 黄金角 137.508° 散布、半径按 sqrt 均匀化：让各团落在 18%~82% 区域里
// 且彼此错开，不会全部叠在中心，融合后才有网状而不是一个亮斑
const GOLDEN = 137.508 * (Math.PI / 180)
const blobs = computed(() => {
  const n = Math.max(0, Math.round(props.blobCount))
  const list: { left: string; top: string; color: string; phase: number }[] = []
  let accent = 0
  for (let i = 0; i < n; i++) {
    const rr = Math.sqrt((i + 0.5) / n) * 32
    // 效果本身是多彩渐变，强调色团才允许按 hueSpread 转色相；
    // 中性团只用线条色、文字色，强调色与底色对比不足时它们补足层次
    const color =
      i % 2 === 0
        ? \`oklch(from var(--fx-accent, #e5482d) l c calc(h + \${(accent % 3) * props.hueSpread}))\`
        : i % 4 === 1
          ? 'var(--fx-line, #d9dce1)'
          : 'color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-line, #d9dce1))'
    accent++
    list.push({
      left: \`\${50 + rr * Math.cos(i * GOLDEN)}%\`,
      top: \`\${50 + rr * Math.sin(i * GOLDEN)}%\`,
      color,
      phase: (i * GOLDEN) % (Math.PI * 2),
    })
  }
  return list
})

const root = ref<HTMLDivElement>()
const blobEls: HTMLElement[] = []
function setBlob(i: number, el: unknown) {
  blobEls[i] = el as HTMLElement
}

let raf = 0
// 累积相位秒数：暂停（speed=0 或减弱动效）时冻结，恢复后从当前相位继续，不重置位置
let phase = 0
let last = 0
let boxW = 0
let boxH = 0
let reduced = false
let ro: ResizeObserver | undefined
let mq: MediaQueryList | undefined

function apply() {
  const sp = props.speed > 0 ? props.speed : 1
  const ampX = (props.driftDistance / 100) * boxW
  const ampY = ((props.driftDistance * 0.6) / 100) * boxH
  for (let i = 0; i < blobs.value.length; i++) {
    const el = blobEls[i]
    const b = blobs.value[i]
    if (!el || !b) continue
    const th = (phase / sp) * Math.PI * 2 + b.phase
    // 半径与透明度呼吸周期为 speed×0.7，并与漂移错开相位（+1.7）
    const th2 = (phase / (sp * 0.7)) * Math.PI * 2 + b.phase + 1.7
    el.style.setProperty('--fx-mesh-tx', \`\${Math.sin(th) * ampX}px\`)
    el.style.setProperty('--fx-mesh-ty', \`\${Math.cos(th) * ampY}px\`)
    el.style.setProperty('--fx-mesh-s', \`\${0.88 + 0.16 * Math.sin(th2)}\`)
    el.style.opacity = \`\${props.intensity * (0.875 + 0.125 * Math.sin(th2))}\`
  }
}

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (props.speed > 0 && !reduced) {
    phase += dt
    apply()
  }
}

function onReduceChange(e: MediaQueryListEvent) {
  reduced = e.matches
}

onMounted(() => {
  const el = root.value
  if (!el) return
  boxW = el.clientWidth
  boxH = el.clientHeight
  // 漂移幅度按容器尺寸换算成 px，卡片极窄或极扁时渐变层不会硬裁切
  ro = new ResizeObserver(() => {
    boxW = el.clientWidth
    boxH = el.clientHeight
    apply()
  })
  ro.observe(el)
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  mq.addEventListener('change', onReduceChange)
  apply()
  last = performance.now()
  raf = requestAnimationFrame(tick)
})

// 暂停状态下改参数也要立刻反映到画面
watch(
  () => [props.speed, props.driftDistance, props.intensity, props.hueSpread, props.blobCount],
  () => nextTick(apply),
)
watch(blobs, () => nextTick(apply))

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  mq?.removeEventListener('change', onReduceChange)
})
<\/script>

<template>
  <div ref="root" class="fx-mesh">
    <div class="fx-mesh__layer" aria-hidden="true">
      <div
        v-for="(b, i) in blobs"
        :key="i"
        class="fx-mesh__blob"
        :ref="(el) => setBlob(i, el)"
        :style="{ left: b.left, top: b.top, '--fx-mesh-color': b.color }"
      ></div>
    </div>
    <div class="fx-mesh__veil" aria-hidden="true"></div>
    <div class="fx-mesh__content"><slot /></div>
  </div>
</template>

<style scoped>
.fx-mesh {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--fx-surface, #fff);
}
.fx-mesh__layer {
  position: absolute;
  inset: 0;
  /* 轻微模糊让边界像流体而不是硬圆 */
  filter: blur(18px);
}
.fx-mesh__blob {
  position: absolute;
  width: 84%;
  height: 84%;
  /* closest-side 保证极扁容器里仍是正圆渐变，不出现硬裁切 */
  background: radial-gradient(circle closest-side, var(--fx-mesh-color) 0%, transparent 72%);
  transform: translate(-50%, -50%)
    translate(var(--fx-mesh-tx, 0px), var(--fx-mesh-ty, 0px))
    scale(var(--fx-mesh-s, 1));
  will-change: transform, opacity;
}
.fx-mesh__veil {
  position: absolute;
  inset: 0;
  /* 中央文字可读性兜底：底色到透明的径向遮罩，只用主题色 */
  background: radial-gradient(
    closest-side at 50% 50%,
    color-mix(in srgb, var(--fx-surface, #fff) 55%, transparent) 0%,
    transparent 100%
  );
}
.fx-mesh__content {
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