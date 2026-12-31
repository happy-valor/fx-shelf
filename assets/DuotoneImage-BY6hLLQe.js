var e=`<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 彩色遮罩从起始边扫到对侧的时间，单位 ms */
    duration?: number
    /** 彩色还原的起始方向 */
    revealFrom?: 'left' | 'right' | 'top' | 'bottom'
    /** 双色与彩色交界的羽化宽度，占图片短边百分比，0 为硬边 */
    feather?: number
    /** 彩色层从强调色展开的色相范围，单位度 */
    hueSpread?: number
    /** 图片容器比例 */
    aspectRatio?: string
  }>(),
  { duration: 420, revealFrom: 'left', feather: 16, hueSpread: 120, aspectRatio: '4 / 3' },
)

const root = ref<HTMLDivElement>()
let observer: ResizeObserver | undefined

// 扫动进度交给 CSS 的注册属性 --fx-dt-p，这里只把参数换成能参与 calc 的值
function syncVars() {
  const el = root.value
  if (!el) return
  el.style.setProperty('--fx-dt-dur', \`\${props.duration}ms\`)
  el.style.setProperty('--fx-dt-spread', String(props.hueSpread))
  // feather 按短边算百分比；超过 30% 交界会盖住整张图，自动钳掉
  const short = Math.min(el.clientWidth, el.clientHeight)
  const f = Math.min(Math.max(props.feather, 0), 30)
  el.style.setProperty('--fx-dt-band', \`\${(f / 100) * short}px\`)
}

onMounted(() => {
  syncVars()
  observer = new ResizeObserver(syncVars)
  observer.observe(root.value!)
})
watch(() => [props.duration, props.hueSpread, props.feather], syncVars)
onBeforeUnmount(() => observer?.disconnect())
<\/script>

<template>
  <!-- 触屏设备不跟随 :hover，键盘聚焦按悬停处理 -->
  <div
    ref="root"
    class="fx-dt"
    :class="\`fx-dt--\${revealFrom}\`"
    role="img"
    aria-label="双色调相机图片"
    tabindex="0"
    :style="{ aspectRatio }"
  >
    <svg class="fx-dt__layer fx-dt__layer--color" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect class="bg" x="0" y="0" width="400" height="300" />
      <ellipse class="glow" cx="316" cy="74" rx="118" ry="88" />
      <path class="strap" d="M112 130 C58 168 66 236 120 254 L128 236 C86 218 82 172 122 146 Z" />
      <path class="strap" d="M304 130 C358 168 350 236 296 254 L288 236 C330 218 334 172 294 146 Z" />
      <rect class="hump" x="148" y="96" width="104" height="26" rx="8" />
      <rect class="flash" x="262" y="100" width="30" height="16" rx="5" />
      <rect class="body" x="104" y="118" width="192" height="112" rx="14" />
      <rect class="window" x="122" y="134" width="38" height="24" rx="4" />
      <circle class="dot" cx="272" cy="140" r="5" />
      <circle class="lens1" cx="212" cy="182" r="46" />
      <circle class="lens2" cx="212" cy="182" r="34" />
      <circle class="glass" cx="212" cy="182" r="22" />
      <circle class="glint" cx="204" cy="174" r="6" />
    </svg>
    <svg class="fx-dt__layer fx-dt__layer--duo" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect class="bg" x="0" y="0" width="400" height="300" />
      <ellipse class="glow" cx="316" cy="74" rx="118" ry="88" />
      <path class="strap" d="M112 130 C58 168 66 236 120 254 L128 236 C86 218 82 172 122 146 Z" />
      <path class="strap" d="M304 130 C358 168 350 236 296 254 L288 236 C330 218 334 172 294 146 Z" />
      <rect class="hump" x="148" y="96" width="104" height="26" rx="8" />
      <rect class="flash" x="262" y="100" width="30" height="16" rx="5" />
      <rect class="body" x="104" y="118" width="192" height="112" rx="14" />
      <rect class="window" x="122" y="134" width="38" height="24" rx="4" />
      <circle class="dot" cx="272" cy="140" r="5" />
      <circle class="lens1" cx="212" cy="182" r="46" />
      <circle class="lens2" cx="212" cy="182" r="34" />
      <circle class="glass" cx="212" cy="182" r="22" />
      <circle class="glint" cx="204" cy="174" r="6" />
    </svg>
  </div>
</template>

<style scoped>
/* 注册成 <number> 才能被 transition 平滑插值，中途离开从当前值往回退 */
@property --fx-dt-p {
  syntax: "<number>";
  inherits: true;
  initial-value: 0;
}
.fx-dt {
  position: relative;
  width: 100%;
  max-width: 100%;
  border-radius: 12px;
  overflow: hidden;
  transition: --fx-dt-p var(--fx-dt-dur, 420ms) cubic-bezier(0.22, 0.61, 0.36, 1);
  --fx-dt-c1: oklch(from var(--fx-accent, #e5482d) 0.62 0.15 h);
  --fx-dt-c2: oklch(from var(--fx-accent, #e5482d) 0.52 0.13 calc(h + var(--fx-dt-spread, 120) * 0.5));
  --fx-dt-c3: oklch(from var(--fx-accent, #e5482d) 0.82 0.11 calc(h + var(--fx-dt-spread, 120)));
}
.fx-dt--left { --fx-dt-dir: to right; }
.fx-dt--right { --fx-dt-dir: to left; }
.fx-dt--top { --fx-dt-dir: to bottom; }
.fx-dt--bottom { --fx-dt-dir: to top; }
@media (hover: hover) and (pointer: fine) {
  .fx-dt:hover { --fx-dt-p: 1; }
}
.fx-dt:focus-visible {
  --fx-dt-p: 1;
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 3px;
}
.fx-dt__layer {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
/* 双色层在上：遮罩扫到哪，哪里的双色就退场，露出下面的彩色层 */
.fx-dt__layer--duo { mask-image: linear-gradient(var(--fx-dt-dir, to right), transparent calc((100% + var(--fx-dt-band, 0px)) * var(--fx-dt-p) - var(--fx-dt-band, 0px)), #000 calc((100% + var(--fx-dt-band, 0px)) * var(--fx-dt-p))); }
.fx-dt__layer--duo .bg { fill: var(--fx-surface, #fff); }
.fx-dt__layer--duo .glow { fill: var(--fx-accent, #e5482d); opacity: 0.14; }
.fx-dt__layer--duo .strap { fill: color-mix(in oklab, var(--fx-ink, #16181d) 72%, var(--fx-surface, #fff)); }
.fx-dt__layer--duo .hump,
.fx-dt__layer--duo .body,
.fx-dt__layer--duo .lens1 { fill: var(--fx-ink, #16181d); }
.fx-dt__layer--duo .lens2 { fill: color-mix(in oklab, var(--fx-ink, #16181d) 80%, var(--fx-surface, #fff)); }
.fx-dt__layer--duo .glass { fill: color-mix(in oklab, var(--fx-ink, #16181d) 82%, var(--fx-accent, #e5482d)); }
.fx-dt__layer--duo .window { fill: color-mix(in oklab, var(--fx-surface, #fff) 55%, var(--fx-ink, #16181d)); }
.fx-dt__layer--duo .flash,
.fx-dt__layer--duo .dot,
.fx-dt__layer--duo .glint { fill: var(--fx-accent, #e5482d); }
/* 描边始终走线条色：强调色和文字色对比不足时轮廓也散不掉 */
.fx-dt__layer--duo .hump,
.fx-dt__layer--duo .body,
.fx-dt__layer--duo .lens1,
.fx-dt__layer--duo .lens2,
.fx-dt__layer--duo .window,
.fx-dt__layer--duo .flash { stroke: var(--fx-line, #d9dce1); stroke-width: 2; }
.fx-dt__layer--color .bg { fill: color-mix(in oklab, var(--fx-surface, #fff) 90%, var(--fx-dt-c3)); }
.fx-dt__layer--color .glow { fill: var(--fx-dt-c3); }
.fx-dt__layer--color .strap { fill: color-mix(in oklab, var(--fx-dt-c1) 55%, var(--fx-surface, #fff)); }
.fx-dt__layer--color .hump { fill: color-mix(in oklab, var(--fx-dt-c1) 80%, var(--fx-surface, #fff)); }
.fx-dt__layer--color .body { fill: var(--fx-dt-c1); }
.fx-dt__layer--color .window { fill: color-mix(in oklab, var(--fx-dt-c2) 55%, var(--fx-surface, #fff)); }
.fx-dt__layer--color .flash { fill: color-mix(in oklab, var(--fx-dt-c3) 65%, var(--fx-surface, #fff)); }
.fx-dt__layer--color .dot,
.fx-dt__layer--color .lens1 { fill: var(--fx-dt-c2); }
.fx-dt__layer--color .lens2 { fill: color-mix(in oklab, var(--fx-dt-c2) 70%, var(--fx-ink, #16181d)); }
.fx-dt__layer--color .glass { fill: color-mix(in oklab, var(--fx-dt-c2) 45%, var(--fx-ink, #16181d)); }
.fx-dt__layer--color .glint { fill: color-mix(in oklab, var(--fx-dt-c3) 75%, var(--fx-surface, #fff)); }
.fx-dt__layer--color .hump,
.fx-dt__layer--color .body,
.fx-dt__layer--color .lens1,
.fx-dt__layer--color .lens2,
.fx-dt__layer--color .window,
.fx-dt__layer--color .flash { stroke: color-mix(in oklab, var(--fx-ink, #16181d) 25%, var(--fx-surface, #fff)); stroke-width: 2; }
@media (prefers-reduced-motion: reduce) {
  /* 不扫动，悬停时直接整张切彩色，功能还在 */
  .fx-dt { transition: none; }
}
</style>
`;export{e as default};