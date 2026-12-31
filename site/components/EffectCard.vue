<script setup lang="ts">
import { ref } from 'vue'
import { triggerText, type Effect } from '../registry'
import CopyButton from './CopyButton.vue'
import LiveStage from './LiveStage.vue'

const props = defineProps<{ effect: Effect }>()

// 这几类示例得用手指按着拖、按、划、滚，横扫翻页不跟它们抢
const grabTriggers: Effect['trigger'][] = ['drag', 'press', 'move', 'scroll']
const grab = grabTriggers.includes(props.effect.trigger)

const tilt = ref<HTMLElement>()
function onMove(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  const el = tilt.value!
  const box = el.getBoundingClientRect()
  const x = (e.clientX - box.left) / box.width
  const y = (e.clientY - box.top) / box.height
  el.style.setProperty('--gx', `${x * 100}%`)
  el.style.setProperty('--gy', `${y * 100}%`)
  el.style.setProperty('--ry', `${((x - 0.5) * 7).toFixed(2)}deg`)
  el.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`)
}
function onLeave() {
  tilt.value?.style.removeProperty('--rx')
  tilt.value?.style.removeProperty('--ry')
}
</script>

<template>
  <li>
    <div ref="tilt" class="item" @pointermove="onMove" @pointerleave="onLeave">
      <LiveStage :slug="effect.slug" eager class="stage" :data-stage="effect.slug" :data-grab="grab ? '' : undefined" />
      <a :href="`#/e/${effect.slug}`" class="label">
        <strong>{{ effect.title }}</strong>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
        <span class="sum">{{ effect.summary }}</span>
      </a>
      <div class="foot">
        <span>{{ triggerText[effect.trigger] }}</span>
        <CopyButton v-if="effect.vibe" :text="effect.vibe.prompt" idle="复制描述词" />
      </div>
    </div>
  </li>
</template>

<style scoped>
li {
  min-width: 0;
}
.item {
  --rx: 0deg;
  --ry: 0deg;
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border-radius: 20px;
  background: var(--fx-surface);
  transform: perspective(1000px) rotateX(var(--rx)) rotateY(var(--ry));
  transition: transform 0.7s var(--ease-spring), box-shadow 0.5s var(--ease-out);
}
.item:hover {
  box-shadow: 0 28px 56px -20px rgb(0 0 0 / 0.45);
  transition-duration: 0.15s, 0.5s;
}
/* 跟着指针走的一圈亮边 */
.item::after {
  content: '';
  position: absolute;
  inset: 0;
  padding: 1.5px;
  border-radius: inherit;
  background: radial-gradient(260px circle at var(--gx, 50%) var(--gy, 50%), var(--fx-accent), transparent 70%);
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0;
  transition: opacity 0.4s;
  pointer-events: none;
}
.item:hover::after {
  opacity: 1;
}
.stage {
  height: 320px;
}
.label {
  display: grid;
  flex: 1;
  grid-template-columns: 1fr auto;
  align-content: start;
  gap: 4px 12px;
  padding: 16px 24px 12px;
  text-decoration: none;
}
strong {
  font-size: 18px;
}
.label svg {
  width: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0;
  transform: translateX(-14px);
  transition: transform 0.5s var(--ease-out), opacity 0.25s;
}
.item:hover .label svg,
.label:focus-visible svg {
  opacity: 1;
  transform: none;
}
.label:active svg {
  transform: translateX(6px);
}
.sum {
  grid-column: 1 / -1;
  color: var(--muted);
  font-size: 14px;
}
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px 20px;
  color: var(--muted);
  font-size: 13px;
}
@media (prefers-reduced-motion: reduce) {
  .item {
    transform: none;
  }
}
</style>
