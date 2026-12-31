var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 磨砂模糊强度，单位 px */
    blurStrength?: number
    /** 面板底色透明度，越大越不透明 */
    tintOpacity?: number
    /** 反光扫过时长，单位 ms */
    sheenDuration?: number
    /** 反光带倾斜角度，单位 deg */
    sheenAngle?: number
  }>(),
  { blurStrength: 14, tintOpacity: 0.22, sheenDuration: 900, sheenAngle: -24 },
)

const sheen = ref<HTMLSpanElement>()
let mql: MediaQueryList | null = null
let sweep: Animation | null = null
let settleFrame = 0

function startSweep() {
  const el = sheen.value
  // JS 驱动的动画也要判减弱动态；CSS 关不掉 element.animate
  if (!el || mql?.matches) return
  cancelAnimationFrame(settleFrame)
  // 复用一个反光层：重进先清掉上次离开时钉住的行内样式，不叠加多层
  el.style.cssText = ''
  sweep?.cancel()
  // translateX 按反光层自身宽度算：宽 35%，340% 约合走完 1.2 个面板宽，才真正出到右侧外
  sweep = el.animate(
    [
      { opacity: 0, transform: \`translateX(-140%) rotate(\${props.sheenAngle}deg)\` },
      { opacity: 0.55, transform: \`translateX(100%) rotate(\${props.sheenAngle}deg)\`, offset: 0.45 },
      { opacity: 0, transform: \`translateX(340%) rotate(\${props.sheenAngle}deg)\` },
    ],
    { duration: props.sheenDuration, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
  )
}

function endSweep() {
  const el = sheen.value
  // 已经扫完的反光本来就停在 opacity 0，不用管
  if (!el || !sweep || sweep.playState !== 'running') return
  // 中途离开：把反光钉在当前位，只淡出，不反向扫回
  const t = getComputedStyle(el).transform
  const o = getComputedStyle(el).opacity
  sweep.cancel()
  sweep = null
  el.style.transition = 'none'
  el.style.transform = t
  el.style.opacity = o
  settleFrame = requestAnimationFrame(() => {
    el.style.transition = 'opacity 120ms ease-out'
    el.style.opacity = '0'
  })
}

function onEnter(e: PointerEvent) {
  if (e.pointerType === 'touch') return
  startSweep()
}

onMounted(() => {
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
})

onBeforeUnmount(() => {
  sweep?.cancel()
  cancelAnimationFrame(settleFrame)
})
<\/script>

<template>
  <div
    class="fx-glass"
    :style="{
      '--fx-glass-blur': \`\${blurStrength}px\`,
      '--fx-glass-tint': \`\${tintOpacity}\`,
    }"
    @pointerenter="onEnter"
    @pointerleave="endSweep"
  >
    <span class="fx-glass__shape fx-glass__shape--circle" aria-hidden="true"></span>
    <span class="fx-glass__shape fx-glass__shape--square" aria-hidden="true"></span>
    <span class="fx-glass__shape fx-glass__shape--triangle" aria-hidden="true"></span>
    <span class="fx-glass__tint" aria-hidden="true"></span>
    <span ref="sheen" class="fx-glass__sheen" aria-hidden="true"></span>
    <div class="fx-glass__content"><slot /></div>
  </div>
</template>

<style scoped>
.fx-glass {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 16px;
  box-shadow: 0 6px 18px rgb(from var(--fx-ink, #16181d) r g b / 0.08);
  transition:
    transform 180ms ease-out,
    box-shadow 180ms ease-out;
}
.fx-glass:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 24px rgb(from var(--fx-ink, #16181d) r g b / 0.12);
}

/* 三个几何图形约面板宽的 35%、22%、18%，低透明度垫在半透明层后面 */
.fx-glass__shape {
  position: absolute;
  pointer-events: none;
}
.fx-glass__shape--circle {
  left: 6%;
  top: -6%;
  width: 35%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: rgb(from var(--fx-accent, #e5482d) r g b / 0.3);
}
.fx-glass__shape--square {
  right: 7%;
  bottom: -4%;
  width: 22%;
  aspect-ratio: 1;
  border: 2px solid rgb(from var(--fx-line, #d9dce1) r g b / 0.9);
  background: rgb(from var(--fx-line, #d9dce1) r g b / 0.16);
  transform: rotate(8deg);
}
.fx-glass__shape--triangle {
  left: 44%;
  bottom: 8%;
  width: 18%;
  aspect-ratio: 1;
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
  background: rgb(from var(--fx-ink, #16181d) r g b / 0.14);
}

.fx-glass__tint {
  position: absolute;
  inset: 0;
  background: rgb(from var(--fx-surface, #fff) r g b / var(--fx-glass-tint, 0.22));
  backdrop-filter: blur(var(--fx-glass-blur, 14px));
  -webkit-backdrop-filter: blur(var(--fx-glass-blur, 14px));
}

.fx-glass__sheen {
  position: absolute;
  top: -30%;
  left: 0;
  width: 35%;
  height: 160%;
  opacity: 0;
  /* 高光芯拉满到不透明，再带一条深一点的拖尾边：面板本身是浅底，只有边带反差才看得见斜带扫过 */
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgb(from var(--fx-surface, #fff) r g b / 1) 40%,
    rgb(from var(--fx-surface, #fff) r g b / 0.85) 52%,
    rgb(from var(--fx-ink, #16181d) r g b / 0.22) 62%,
    transparent 100%
  );
}

.fx-glass__content {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 16px;
  color: var(--fx-ink, #16181d);
}

/* 不支持 backdrop-filter 时糊形不糊层：图形自己模糊，底色提浓保住透明感 */
@supports not ((backdrop-filter: blur(2px)) or (-webkit-backdrop-filter: blur(2px))) {
  .fx-glass__shape {
    filter: blur(var(--fx-glass-blur, 14px));
  }
  .fx-glass__tint {
    background: rgb(from var(--fx-surface, #fff) r g b / max(var(--fx-glass-tint, 0.22), 0.55));
  }
}

@media (prefers-reduced-motion: reduce) {
  .fx-glass {
    transition: none;
  }
  .fx-glass:hover {
    transform: none;
  }
}
</style>
`;export{e as default};