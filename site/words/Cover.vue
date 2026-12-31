<script setup lang="ts">
defineProps<{ kind: number; still?: boolean }>()
const rings = Array.from({ length: 11 }, (_, i) => i)
// 海面反光：越近越宽，长短和左右都不齐，才像水
const waves = Array.from({ length: 34 }, (_, i) => {
  const near = i / 33
  const wide = (10 + near * 120) * (0.35 + 0.65 * Math.abs(Math.sin(i * 2.4)))
  return { x: 150 + Math.sin(i * 5.1) * near * 34 - wide / 2, y: 249 + near ** 1.5 * 148, wide, high: 1 + near * 2.6, seen: (0.95 - near * 0.62) * (0.55 + 0.45 * Math.abs(Math.cos(i * 1.7))) }
})
</script>

<template>
  <!-- 0：隧道尽头的灯；1：海面上的月亮。都是画出来的，没有图片 -->
  <svg class="art" :class="{ still }" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="cv-core"><stop offset="0" stop-color="#fff3df" /><stop offset=".16" stop-color="#ffc38a" /><stop offset=".42" stop-color="#ff6a35" /><stop offset=".72" stop-color="#8e1f1c" /><stop offset="1" stop-color="#1c0a12" /></radialGradient>
      <linearGradient id="cv-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07121f" /><stop offset=".5" stop-color="#12405a" /><stop offset=".6" stop-color="#5fb7b4" /><stop offset=".605" stop-color="#0d3346" /><stop offset="1" stop-color="#050d17" /></linearGradient>
      <radialGradient id="cv-moon"><stop offset="0" stop-color="#fffbe9" /><stop offset=".3" stop-color="#ffe9b8" /><stop offset=".34" stop-color="#ffe9b8" stop-opacity=".42" /><stop offset="1" stop-color="#7fd6cf" stop-opacity="0" /></radialGradient>
      <filter id="cv-soft"><feGaussianBlur stdDeviation="5" /></filter>
    </defs>
    <g v-if="kind === 0">
      <rect width="400" height="400" fill="#12060c" />
      <circle cx="236" cy="176" r="250" fill="url(#cv-core)" />
      <g class="tunnel">
        <g v-for="i in rings" :key="i" class="ring" :style="{ animationDelay: `${-i * 1.1}s` }">
          <rect x="-270" y="-220" width="540" height="480" rx="190" fill="none" stroke="#160509" stroke-width="58" />
          <path d="M-262 60a190 190 0 0 1 60-190" fill="none" stroke="#ffb27a" stroke-width="7" stroke-linecap="round" />
          <path d="M262 60a190 190 0 0 0-60-190" fill="none" stroke="#ff7a45" stroke-width="4" stroke-linecap="round" />
        </g>
      </g>
      <circle cx="236" cy="176" r="26" fill="#fff6e6" filter="url(#cv-soft)" />
      <path d="M236 190 96 400h60zM240 190l96 210h-46z" fill="#ffb27a" opacity=".5" filter="url(#cv-soft)" />
    </g>
    <g v-else>
      <rect width="400" height="400" fill="url(#cv-sky)" />
      <circle cx="150" cy="150" r="150" fill="url(#cv-moon)" />
      <g v-for="(w, i) in waves" :key="i" class="glint" :style="{ animationDelay: `${-i * 0.73}s` }">
        <rect :x="w.x" :y="w.y" :width="w.wide" :height="w.high" rx="1.5" fill="#ffeec4" :opacity="w.seen" />
      </g>
      <path d="M0 246c60-9 90-3 128-7s90-12 140-5 90 3 132 9v4H0z" fill="#061522" opacity=".85" />
    </g>
  </svg>
</template>

<style scoped>
.art {
  display: block;
  width: 100%;
  height: 100%;
}
.ring {
  transform-origin: 0 0;
  animation: come 12.1s linear infinite;
}
.tunnel {
  transform: translate(236px, 176px);
}
/* 灯圈从远处一圈圈迎面过来 */
@keyframes come {
  0% { transform: scale(0.045); opacity: 0; }
  12% { opacity: 0.9; }
  55% { transform: scale(0.36); }
  100% { transform: scale(1.35); opacity: 1; }
}
.glint {
  transform-origin: 150px 0;
  animation: sway 4.6s ease-in-out infinite alternate;
}
@keyframes sway {
  from { transform: scaleX(0.72) translateX(-5px); }
  to { transform: scaleX(1.22) translateX(6px); }
}
/* 只拿来当光晕时不动，省得每帧重算模糊 */
.still .ring,
.still .glint { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .ring, .glint { animation-play-state: paused; }
}
</style>
