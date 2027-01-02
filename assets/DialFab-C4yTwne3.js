var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 外圈半径，决定转盘大小和图标间距；小于 90 按 90 处理，避免图标重叠 */
    radius?: number
    /** 外圈图标数量与无障碍名称，建议 3～8，少于 3 时退化为普通圆形按钮 */
    items?: string[]
    /** 点击外圈空白段一次施加的初始角速度（度/秒），连点累加，封顶 impulse×2.5 */
    impulse?: number
    /** 惯性衰减系数，按 60fps 每帧相乘，越大转盘转得越久 */
    friction?: number
    /** 当前选中图标索引，支持 v-model，转盘停稳后回写 */
    modelValue?: number
  }>(),
  { radius: 120, items: () => ['回复', '转发', '归档', '标记', '删除'], impulse: 260, friction: 0.94, modelValue: 0 },
)
const emit = defineEmits<{ (e: 'update:modelValue', index: number): void; (e: 'select', index: number): void }>()

const open = ref(false)
const index = ref(props.modelValue)
const wheel = ref<HTMLDivElement>()
// 转盘角度/角速度放普通变量：惯性逐帧只写一个 CSS 自定义属性，不每帧触发渲染
let angle = 0
let vel = 0
let forced: number | null = null // 目标角度（吸附中），null = 吸附到最近槽位
let opened = false
let raf = 0
let timer = 0

const R = computed(() => Math.max(90, props.radius))
const n = computed(() => Math.max(1, props.items.length))
const dialable = computed(() => props.items.length >= 3)
const step = computed(() => 360 / n.value)
// 图标多、圆环小时压缩图标直径（最小 32px），点击热区始终保持 44px
const glyph = computed(() => Math.max(32, Math.min(44, (2 * Math.PI * R.value) / n.value - 26)))

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const norm = (i: number) => ((i % n.value) + n.value) % n.value
// 在一圈的等价角里取离当前最近的，保证从最短方向转过去
const equiv = (t: number) => t + 360 * Math.round((angle - t) / 360)
const nearest = () => step.value * Math.round(angle / step.value)
const paint = () => wheel.value?.style.setProperty('--fx-dial-a', \`\${angle}deg\`)
const stop = () => {
  cancelAnimationFrame(raf)
  window.clearTimeout(timer)
  raf = timer = 0
}
function tick() {
  angle += vel / 60
  vel *= props.friction
  paint()
  if (Math.abs(vel) >= 12) return void (raf = requestAnimationFrame(tick))
  raf = 0
  settleTo(forced ?? nearest())
}
// 吸附：先滑到目标并越过头最多 6°，再用弹簧曲线回正；减弱动态时直接落位
function settleTo(to: number) {
  const el = wheel.value
  const now = equiv(to)
  if (!el || reduced()) return (angle = now), paint(), finish(now)
  stop()
  const dir = Math.sign(vel) || Math.sign(now - angle) || 1
  el.style.transition = '--fx-dial-a 160ms cubic-bezier(0.33,1,0.68,1)'
  angle = now + dir * Math.min(6, Math.abs(now - angle) / 2)
  paint()
  timer = window.setTimeout(() => {
    el.style.transition = '--fx-dial-a 180ms cubic-bezier(0.34,1.56,0.64,1)'
    angle = now
    paint()
    timer = window.setTimeout(() => finish(now), 190)
  }, 170)
}
function finish(to: number) {
  vel = 0
  forced = null
  wheel.value?.style.removeProperty('transition')
  const i = norm(Math.round(-to / step.value))
  if (i !== index.value) {
    index.value = i
    emit('update:modelValue', i)
  }
}
function startSpin() {
  stop()
  if (!wheel.value) return
  if (reduced()) return settleTo(forced ?? nearest())
  wheel.value.style.transition = 'none'
  raf = requestAnimationFrame(tick)
}
// 点外圈空白段：中心左侧逆时针、右侧顺时针
function onPad(e: MouseEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const dir = e.clientX - r.left - r.width / 2 < 0 ? -1 : 1
  forced = null
  const max = props.impulse * 2.5
  vel = Math.max(-max, Math.min(max, vel + dir * props.impulse))
  if (reduced()) settleTo(nearest() + dir * step.value)
  else startSpin()
}
// 键盘等价路径：空白段聚焦后用左右方向键一格一格转
function onKey(e: KeyboardEvent) {
  forced = null
  settleTo(nearest() + (e.key === 'ArrowLeft' ? -1 : 1) * step.value)
}
function onItem(i: number) {
  if (i === index.value) return void emit('select', i) // 顶部已选中：不再旋转
  forced = equiv(-i * step.value)
  const d = forced - angle
  // 初速由角度差和 impulse 决定，并混入当前角速度，连点不同图标时不会跳变
  const want = Math.sign(d) * Math.max(props.impulse * 0.5, Math.abs(d) * 1.6)
  const max = props.impulse * 2.5
  vel = Math.max(-max, Math.min(max, vel * 0.3 + want * 0.7))
  startSpin()
}
function toggle() {
  if (!dialable.value) return void emit('select', index.value)
  if (open.value) {
    stop() // 旋转中关闭：冻结当前角度，重新打开时恢复
    vel = 0
    forced = null
    wheel.value?.style.removeProperty('transition')
  } else if (!opened) {
    opened = true
    angle = -index.value * step.value
    paint()
  }
  open.value = !open.value
}
// 外部改了 v-model：打开状态下转盘自己转到那一格
watch(() => props.modelValue, (v) => {
  if (v === index.value || !dialable.value) return
  index.value = v
  if (!open.value) return
  forced = null
  settleTo(equiv(-v * step.value))
})
onBeforeUnmount(stop)
<\/script>

<template>
  <div
    class="fx-dial"
    :class="{ 'fx-dial--open': open }"
    :style="{ '--fx-dial-r': \`\${R}px\`, '--fx-dial-g': \`\${glyph}px\` }"
  >
    <div v-if="dialable" ref="wheel" class="fx-dial__wheel">
      <span class="fx-dial__ring" aria-hidden="true"></span>
      <button
        type="button"
        class="fx-dial__pad"
        aria-label="转动转盘"
        :disabled="!open"
        @click="onPad"
        @keydown.left="onKey"
        @keydown.right="onKey"
      ></button>
      <button
        v-for="(label, i) in props.items"
        :key="i"
        type="button"
        class="fx-dial__item"
        :class="[\`fx-dial__i\${i % 5}\`, { 'is-on': i === index }]"
        :style="{ '--fx-dial-ia': \`\${i * step}deg\`, '--fx-dial-d': i }"
        :aria-label="label"
        :disabled="!open"
        @click="onItem(i)"
      >
        <span class="fx-dial__glyph" aria-hidden="true"></span>
      </button>
    </div>
    <button
      type="button"
      class="fx-dial__center"
      :aria-label="open ? '关闭转盘' : '展开转盘'"
      :aria-expanded="dialable ? open : undefined"
      @click="toggle"
    >
      <span class="fx-dial__plus" aria-hidden="true"></span>
    </button>
  </div>
</template>

<style scoped>
/* 注册转盘角度后，吸附阶段才能用 CSS 过渡补间 --fx-dial-a，惯性阶段由 rAF 直接写值 */
@property --fx-dial-a { syntax: '<angle>'; inherits: true; initial-value: 0deg; }
@property --fx-dial-dist { syntax: '<length>'; inherits: false; initial-value: 0px; }
.fx-dial { position: relative; width: calc(var(--fx-dial-r) * 2 + 44px); height: calc(var(--fx-dial-r) * 2 + 44px); }
.fx-dial__wheel { position: absolute; inset: 0; transform: rotate(var(--fx-dial-a)); }
.fx-dial__pad { position: absolute; inset: 0; border: 0; border-radius: 50%; padding: 0; background: none; cursor: pointer; }
.fx-dial__ring {
  position: absolute; left: 50%; top: 50%; width: calc(var(--fx-dial-r) * 2); height: calc(var(--fx-dial-r) * 2);
  margin: calc(var(--fx-dial-r) * -1); border: 1px solid color-mix(in srgb, var(--fx-ink) 22%, transparent);
  border-radius: 50%; pointer-events: none; transform: scale(0); opacity: 0;
  transition-property: transform, opacity; transition-duration: 220ms; transition-timing-function: ease-in;
}
.fx-dial--open .fx-dial__ring {
  transform: scale(1); opacity: 1; transition-duration: 260ms; transition-timing-function: cubic-bezier(0.22,1,0.36,1);
}
.fx-dial__item {
  position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; margin: -22px 0 0 -22px;
  border: 0; padding: 0; background: none; cursor: pointer; opacity: 0;
  /* 先按自身角度站到圆环上，再反向抵消自身角度与转盘旋转，图标始终正立 */
  transform: rotate(var(--fx-dial-ia)) translateY(calc(-1 * var(--fx-dial-dist))) rotate(calc(-1 * var(--fx-dial-ia))) rotate(calc(-1 * var(--fx-dial-a)));
  transition-property: --fx-dial-dist, opacity; transition-duration: 220ms; transition-timing-function: ease-in;
  transition-delay: calc(var(--fx-dial-d) * 30ms);
}
.fx-dial--open .fx-dial__item {
  --fx-dial-dist: var(--fx-dial-r); opacity: 1;
  transition-duration: 260ms; transition-timing-function: cubic-bezier(0.22,1,0.36,1);
}
.fx-dial__glyph {
  position: absolute; left: 50%; top: 50%; width: var(--fx-dial-g); height: var(--fx-dial-g); border-radius: 50%;
  color: color-mix(in srgb, var(--fx-ink) 65%, transparent); transform: translate(-50%, -50%);
  transition-property: background-color, color, transform; transition-duration: 180ms; transition-timing-function: ease-out;
}
.fx-dial__item.is-on .fx-dial__glyph {
  background: var(--fx-accent, #e5482d); color: var(--fx-ink, #16181d); transform: translate(-50%, -50%) scale(1.35);
}
.fx-dial__glyph::before, .fx-dial__glyph::after { content: ''; position: absolute; }
/* 五个图标全部用几何标记绘制，不依赖图片和字体 */
.fx-dial__i0 .fx-dial__glyph::before { left: 56%; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-top: 2px solid; border-right: 2px solid; border-radius: 1px; transform: rotate(-135deg); }
.fx-dial__i0 .fx-dial__glyph::after { top: 50%; left: 58%; width: 9px; height: 2px; margin-top: -1px; background: currentColor; }
.fx-dial__i1 .fx-dial__glyph::before { left: 44%; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-top: 2px solid; border-right: 2px solid; border-radius: 1px; transform: rotate(45deg); }
.fx-dial__i1 .fx-dial__glyph::after { top: 50%; right: 58%; width: 9px; height: 2px; margin-top: -1px; background: currentColor; }
.fx-dial__i2 .fx-dial__glyph::before { left: 50%; top: calc(50% + 3px); width: 14px; height: 11px; margin-left: -7px; border: 2px solid; border-radius: 0 0 2px 2px; }
.fx-dial__i2 .fx-dial__glyph::after { left: 50%; top: calc(50% - 9px); width: 18px; height: 3px; margin-left: -9px; border-radius: 1px; background: currentColor; }
.fx-dial__i3 .fx-dial__glyph::before { left: calc(50% - 6px); top: 50%; width: 2px; height: 17px; margin-top: -8px; background: currentColor; }
.fx-dial__i3 .fx-dial__glyph::after { left: calc(50% - 5px); top: calc(50% - 5px); width: 0; height: 0; border-top: 5px solid transparent; border-bottom: 5px solid transparent; border-left: 9px solid currentColor; }
.fx-dial__i4 .fx-dial__glyph::before { left: 50%; top: calc(50% + 4px); width: 12px; height: 11px; margin-left: -6px; border: 2px solid; border-top: 0; border-radius: 0 0 2px 2px; }
.fx-dial__i4 .fx-dial__glyph::after { left: 50%; top: calc(50% - 8px); width: 18px; height: 2px; margin-left: -9px; background: currentColor; }
.fx-dial__center {
  position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px; z-index: 2;
  border: 0; border-radius: 50%; background: var(--fx-accent, #e5482d); color: var(--fx-ink, #16181d);
  cursor: pointer; box-shadow: 0 2px 10px rgb(0 0 0 / 0.18);
}
.fx-dial__plus { position: absolute; inset: 0; }
.fx-dial__plus::before, .fx-dial__plus::after {
  content: ''; position: absolute; left: 50%; top: 50%; width: 18px; height: 2px; margin: -1px 0 0 -9px;
  border-radius: 1px; background: currentColor;
  transition-property: transform; transition-duration: 220ms; transition-timing-function: ease-in;
}
.fx-dial__plus::before { transform: rotate(0deg); }
.fx-dial__plus::after { transform: rotate(90deg); }
.fx-dial--open .fx-dial__plus::before { transform: rotate(45deg); }
.fx-dial--open .fx-dial__plus::after { transform: rotate(135deg); }
.fx-dial--open .fx-dial__plus::before, .fx-dial--open .fx-dial__plus::after {
  transition-duration: 260ms; transition-timing-function: cubic-bezier(0.22,1,0.36,1);
}
.fx-dial__center:focus-visible, .fx-dial__pad:focus-visible, .fx-dial__item:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 3px;
}
.fx-dial__pad:disabled, .fx-dial__item:disabled { pointer-events: none; }
@media (prefers-reduced-motion: reduce) {
  .fx-dial__ring, .fx-dial__item, .fx-dial__glyph, .fx-dial__plus::before, .fx-dial__plus::after { transition: none; }
}
</style>
`;export{e as default};