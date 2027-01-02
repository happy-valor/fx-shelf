var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 占位块行数 */
    rows?: number
    /** 单行扫光一轮的毫秒数 */
    duration?: number
    /** 相邻占位块扫光启动的延迟毫秒数 */
    stagger?: number
    /** 高光带宽度，单位 px */
    highlightWidth?: number
    /** 是否循环扫光；停止时高光在 150ms 内淡出 */
    playing?: boolean
  }>(),
  { rows: 3, duration: 1200, stagger: 120, highlightWidth: 120, playing: true },
)

// 下限 300ms：再快就成了高频闪烁
const cycle = computed(() => Math.max(props.duration, 300))

const root = ref<HTMLDivElement>()
const blockWidth = ref(0)
const visible = ref(true)
const reduced = ref(false)
const fading = ref(false)

const running = computed(
  () => props.playing && visible.value && !reduced.value && blockWidth.value > 0,
)

const rowWidths = computed(() =>
  Array.from({ length: Math.max(props.rows, 0) }, (_, i) => (i === 0 ? '35%' : '100%')),
)

// 高光带最长取块宽 1.5 倍，块太窄时不至于整行铺满、看不出扫过
const bandWidth = computed(() =>
  Math.min(Math.max(props.highlightWidth, 0), blockWidth.value * 1.5),
)

let frame = 0
let fadeTimer = 0
let resizeObserver: ResizeObserver | null = null
let intersectionObserver: IntersectionObserver | null = null
let mq: MediaQueryList | null = null

function onReducedChange(e: MediaQueryListEvent) {
  reduced.value = e.matches
}

// ResizeObserver 可能连续触发，用 rAF 合并一次宽度读取
function measure() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    blockWidth.value = root.value?.clientWidth ?? 0
  })
}

watch(running, (now, prev) => {
  clearTimeout(fadeTimer)
  if (prev && !now) {
    // 停止：先挂 150ms 淡出，再摘掉高光
    fading.value = true
    fadeTimer = setTimeout(() => {
      fading.value = false
    }, 150)
  } else {
    fading.value = false
  }
})

onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mq.matches
  mq.addEventListener('change', onReducedChange)
  resizeObserver = new ResizeObserver(measure)
  resizeObserver.observe(root.value!)
  // 宽度为 0 或滚出视口都算不可见：暂停后高光被摘掉，恢复时从块外重新扫入
  intersectionObserver = new IntersectionObserver((entries) => {
    visible.value = entries[0]?.isIntersecting ?? true
  })
  intersectionObserver.observe(root.value!)
  measure()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  clearTimeout(fadeTimer)
  mq?.removeEventListener('change', onReducedChange)
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
})
<\/script>

<template>
  <div
    ref="root"
    class="fx-skeleton"
    :style="{ '--fx-skel-w': \`\${blockWidth}px\`, '--fx-skel-cycle': \`\${cycle}ms\` }"
    :aria-busy="running ? 'true' : 'false'"
  >
    <div
      v-for="(w, i) in rowWidths"
      :key="i"
      class="fx-skeleton__row"
      :style="{ width: w, '--fx-skel-delay': \`\${i * stagger}ms\` }"
      aria-hidden="true"
    >
      <span
        v-if="running || fading"
        class="fx-skeleton__band"
        :class="{ 'fx-skeleton__band--fade': fading }"
        :style="{ width: \`\${bandWidth}px\` }"
      >
        <span class="fx-skeleton__glow" />
      </span>
    </div>
  </div>
</template>

<style scoped>
.fx-skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 100%;
}
.fx-skeleton__row {
  position: relative;
  height: 14px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 12%, var(--fx-surface, #fff));
  overflow: hidden;
}
/* 外层只管匀速位移，透明度淡入淡出走里层，两套缓动互不干扰 */
.fx-skeleton__band {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  animation: fx-skeleton-move var(--fx-skel-cycle) linear var(--fx-skel-delay) infinite backwards;
}
/* 停在当前位置淡出，而不是跳回块外 */
.fx-skeleton__band--fade {
  animation-play-state: paused;
  opacity: 0;
  transition: opacity 150ms ease-out;
}
.fx-skeleton__glow {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--fx-ink, #16181d) 30%, var(--fx-surface, #fff)) 50%,
    transparent
  );
  animation: fx-skeleton-glow var(--fx-skel-cycle) ease-in-out var(--fx-skel-delay) infinite backwards;
}
@keyframes fx-skeleton-move {
  0% {
    transform: translateX(calc(var(--fx-skel-w) * -0.2));
  }
  70% {
    transform: translateX(calc(var(--fx-skel-w) * 1.2));
  }
  100% {
    transform: translateX(calc(var(--fx-skel-w) * 1.2));
  }
}
/* 70% 行程扫完；两端各 15% 行程淡入淡出，换算到整周期是 10.5% / 59.5%；后 30% 停在块外 */
@keyframes fx-skeleton-glow {
  0% {
    opacity: 0;
  }
  10.5% {
    opacity: 1;
  }
  59.5% {
    opacity: 1;
  }
  70% {
    opacity: 0;
  }
  100% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fx-skeleton__band,
  .fx-skeleton__glow {
    animation: none;
  }
}
</style>
`;export{e as default};