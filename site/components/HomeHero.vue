<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { play } from '../autoplay'
import { effects } from '../registry'
import { reducedMotion, useScrub } from '../useScrub'
import LiveStage from './LiveStage.vue'

defineEmits<{ browse: [] }>()

// 5 列 × 4 行的墙，效果不够就从头再排，错开几位免得左右挨着同一个
const COLS = 5
const ROWS = 4
const wall = Array.from({ length: COLS }, (_, c) =>
  Array.from({ length: ROWS }, (_, r) => effects[(c * ROWS + r + (c * ROWS + r >= effects.length ? 3 : 0)) % effects.length]!),
)

const root = ref<HTMLElement>()
useScrub(root, (p) => root.value?.style.setProperty('--p', p.toFixed(4)))

function onMove(e: PointerEvent) {
  root.value?.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3))
  root.value?.style.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3))
}

let timer = 0
onMounted(() => {
  if (reducedMotion()) return
  timer = window.setInterval(() => {
    if (document.hidden || scrollY > innerHeight * 2.4) return
    const cells = [...root.value!.querySelectorAll<HTMLElement>('.cell')].filter((c) => /click|move/.test(c.dataset.trigger!))
    const cell = cells[Math.floor(Math.random() * cells.length)]
    play(cell, cell?.dataset.trigger as 'click' | 'move')
  }, 700)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section ref="root" class="hero" @pointermove="onMove">
    <div class="pin">
      <div class="space" aria-hidden="true" inert>
        <div class="wall">
          <div v-for="(col, c) in wall" :key="c" class="col" :style="{ '--c': c % 2 ? 1 : -1 }">
            <div v-for="(e, r) in col" :key="r" class="cell" :data-trigger="e.trigger">
              <LiveStage :slug="e.slug" class="stage" />
            </div>
          </div>
        </div>
      </div>
      <div class="veil" aria-hidden="true"></div>
      <div class="words">
        <h1 aria-label="动效货架">
          <span v-for="(ch, i) in '动效货架'" :key="i" class="mask" aria-hidden="true"><span :style="{ '--i': i }">{{ ch }}</span></span>
        </h1>
        <button type="button" @click="$emit('browse')">看全部 {{ effects.length }} 个</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  --p: 0;
  --mx: 0;
  --my: 0;
  height: 260vh;
}
.pin {
  position: sticky;
  top: 0;
  height: 100vh;
  overflow: hidden;
}
.space {
  position: absolute;
  inset: 0;
  perspective: 1500px;
}
/* 墙从斜躺着到正对着你，全由滚动进度推 */
.wall {
  --q: calc(1 - var(--p));
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  grid-template-columns: repeat(5, 360px);
  gap: 24px;
  translate: calc(-50% + var(--q) * 14vw) calc(-50% - var(--q) * 6vh);
  transform: rotateX(calc(var(--q) * 48deg - var(--my) * 5deg)) rotateY(calc(var(--mx) * 6deg))
    rotateZ(calc(var(--q) * -26deg)) scale(calc(1.02 - var(--q) * 0.06));
  transform-style: preserve-3d;
  will-change: transform;
}
.col {
  display: grid;
  gap: 24px;
  align-content: start;
  transform: translateY(calc(var(--c) * (var(--p) * 150px - 40px)));
}
.cell {
  overflow: hidden;
  border-radius: 14px;
  background: var(--fx-surface);
  box-shadow: 0 30px 60px rgb(0 0 0 / 0.28);
}
.stage {
  height: 300px;
}
.veil {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to top, var(--page) 4%, transparent 55%),
    linear-gradient(to right, var(--page), transparent 58%);
  opacity: calc(1 - var(--p) * 1.6);
  pointer-events: none;
}
.words {
  --out: clamp(0, var(--p) * 2.6, 1);
  position: absolute;
  bottom: 9vh;
  left: max(24px, calc(50vw - 616px));
  opacity: calc(1 - var(--out));
  transform: translateY(calc(var(--out) * -18vh));
}
h1 {
  margin: 0 0 28px -0.04em;
  font-size: clamp(68px, 13.5vw, 208px);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.05em;
  white-space: nowrap;
}
.mask {
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
}
.mask > span {
  display: inline-block;
  animation: rise 0.9s var(--ease-out) calc(0.1s + var(--i) * 0.08s) backwards;
}
@keyframes rise {
  from {
    transform: translateY(105%) rotate(6deg);
  }
}
button {
  min-height: 48px;
  padding: 0 28px;
  border: 0;
  border-radius: 999px;
  background: var(--fx-accent);
  color: #16181d;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.5s var(--ease-spring), background 0.35s var(--ease-out);
}
button:hover {
  background: color-mix(in srgb, var(--fx-accent) 82%, #fff);
}
button:active {
  transform: scale(0.96);
}
@media (max-width: 720px) {
  .wall {
    grid-template-columns: repeat(5, 280px);
    gap: 16px;
    translate: calc(-50% + var(--q) * 10vw) calc(-50% - var(--q) * 14vh);
  }
  .col {
    gap: 16px;
  }
  .stage {
    height: 250px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hero {
    height: 100vh;
  }
  .mask > span {
    animation: none;
  }
}
</style>
