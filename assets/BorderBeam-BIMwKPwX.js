var e=`<script setup lang="ts">
withDefaults(
  defineProps<{
    /** 光束绕一圈的秒数 */
    duration?: number
    /** 边框粗细，单位 px */
    thickness?: number
    /** 圆角，单位 px */
    radius?: number
  }>(),
  { duration: 5, thickness: 2, radius: 16 },
)
<\/script>

<template>
  <div
    class="fx-beam"
    :style="{ '--duration': \`\${duration}s\`, '--thickness': \`\${thickness}px\`, '--radius': \`\${radius}px\` }"
  >
    <slot />
  </div>
</template>

<style scoped>
@property --fx-beam-angle {
  syntax: '<angle>';
  inherits: false;
  initial-value: 0deg;
}
.fx-beam {
  position: relative;
  border-radius: var(--radius);
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  box-shadow: inset 0 0 0 1px var(--fx-line, #d9dce1);
}
/* 只露出边框那一圈：内容区用 mask 挖掉 */
.fx-beam::before {
  content: '';
  position: absolute;
  inset: 0;
  padding: var(--thickness);
  border-radius: inherit;
  background: conic-gradient(
    from var(--fx-beam-angle),
    transparent 0 68%,
    var(--fx-accent, #e5482d) 92%,
    transparent 100%
  );
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  pointer-events: none;
  animation: fx-beam-spin var(--duration) linear infinite;
}
@keyframes fx-beam-spin {
  to {
    --fx-beam-angle: 360deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-beam::before {
    animation: none;
  }
}
</style>
`;export{e as default};