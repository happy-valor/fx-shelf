var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 最终要显示的目标文字 */
    text?: string
    /** 单个字符从开始乱序到定住的时长，单位 ms */
    duration?: number
    /** 从左到右相邻字符定住的时间差，单位 ms */
    stagger?: number
    /** 乱序时随机替换使用的字符池 */
    charset?: string
    /** 乱序时字符在占位内的最大偏移像素 */
    jitter?: number
  }>(),
  { text: 'READY', duration: 650, stagger: 50, charset: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?', jitter: 4 },
)

type Cell = {
  target: string
  char: string
  x: number
  y: number
  /** 定住顺序：空格为 -1 不参与，其余按非空格从左到右编号 */
  seq: number
  phase: 'idle' | 'scrambling' | 'settling' | 'leaving'
  flash: boolean
}

const cells = ref<Cell[]>([])
const pool = computed(() => [...props.charset])

let timer: ReturnType<typeof setInterval> | undefined
let startedAt = 0
let reduced = false
const flashes = new Set<ReturnType<typeof setTimeout>>()

// 每个字符一个占位格，格宽由隐形幽灵字符决定，乱序换字不会推动后面的字
function rebuild() {
  stop()
  let seq = 0
  cells.value = [...props.text].map((c) => ({
    target: c,
    char: c,
    x: 0,
    y: 0,
    seq: c === ' ' ? -1 : seq++,
    phase: 'idle',
    flash: false,
  }))
}
// immediate 的 watcher 在 setup 里同步跑，声明必须放在它前面，否则碰 TDZ
watch(() => props.text, rebuild, { immediate: true })

function stop() {
  if (timer !== undefined) clearInterval(timer)
  timer = undefined
  for (const t of flashes) clearTimeout(t)
  flashes.clear()
}

function randomOffset() {
  return (Math.random() * 2 - 1) * Math.max(0, props.jitter)
}

function start() {
  if (reduced || !pool.value.length || !cells.value.length) return
  // 再次悬停先拆掉旧的一套定时器，避免多套动画叠加
  stop()
  for (const c of cells.value) {
    c.flash = false
    if (c.seq < 0) continue
    c.phase = 'scrambling'
    c.char = pool.value[Math.floor(Math.random() * pool.value.length)]!
    c.x = randomOffset()
    c.y = randomOffset()
  }
  startedAt = performance.now()
  timer = setInterval(tick, 50)
}

function tick() {
  const elapsed = performance.now() - startedAt
  let done = true
  for (const c of cells.value) {
    if (c.seq < 0) continue
    if (elapsed < props.duration + c.seq * props.stagger) {
      done = false
      c.char = pool.value[Math.floor(Math.random() * pool.value.length)]!
      c.x = randomOffset()
      c.y = randomOffset()
      continue
    }
    if (c.phase === 'settling') continue
    c.phase = 'settling'
    c.char = c.target
    c.x = 0
    c.y = 0
    c.flash = true
    const t = setTimeout(() => {
      c.flash = false
      flashes.delete(t)
    }, 360)
    flashes.add(t)
  }
  if (done && timer !== undefined) clearInterval(timer)
  if (done) timer = undefined
}

function leave() {
  stop()
  for (const c of cells.value) {
    // 已定住的保持目标文字；还在乱序的立刻换回目标文字，偏移归零
    if (c.phase !== 'scrambling') continue
    c.phase = 'leaving'
    c.char = c.target
    c.x = 0
    c.y = 0
  }
}

onMounted(() => {
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
})
onBeforeUnmount(stop)
<\/script>

<template>
  <span class="fx-scr" role="text" :aria-label="text" @pointerenter="start" @pointerleave="leave">
    <span v-for="(c, i) in cells" :key="i" class="fx-scr__cell" aria-hidden="true">
      <span class="fx-scr__ghost">{{ c.target }}</span>
      <span
        class="fx-scr__live"
        :class="[\`is-\${c.phase}\`, { 'is-flash': c.flash }]"
        :style="{ transform: \`translate(\${c.x}px, \${c.y}px)\` }"
      >{{ c.char }}</span>
    </span>
  </span>
</template>

<style scoped>
.fx-scr {
  display: inline-block;
  color: var(--fx-ink, #16181d);
  line-height: 1.2;
}
.fx-scr__cell {
  position: relative;
  display: inline-block;
}
/* 幽灵字符撑出占位宽高，绝对定位的活动字符盖在上面 */
.fx-scr__ghost {
  visibility: hidden;
  white-space: pre;
}
.fx-scr__live {
  position: absolute;
  left: 0;
  top: 0;
  white-space: pre;
}
.fx-scr__live.is-scrambling {
  transition: transform 90ms linear, color 260ms linear;
}
.fx-scr__live.is-settling {
  transition: transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1), color 260ms linear;
}
.fx-scr__live.is-leaving {
  transition: transform 200ms ease-out, color 260ms linear;
}
.fx-scr__live.is-flash {
  color: var(--fx-accent, #e5482d);
}
@media (prefers-reduced-motion: reduce) {
  .fx-scr__live {
    transform: none;
    transition: none;
  }
}
</style>
`;export{e as default};