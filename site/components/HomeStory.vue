<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { play } from '../autoplay'
import { effects } from '../registry'
import { reducedMotion, useScrub } from '../useScrub'
import CopyButton from './CopyButton.vue'
import LiveStage from './LiveStage.vue'

// 下架的自动跳过，不够就拿最新的补
const wanted = ['spotlight-card', 'number-roll', 'brutal-button', 'mesh-gradient']
const steps = [...wanted.flatMap((s) => effects.filter((e) => e.slug === s)), ...effects.filter((e) => !wanted.includes(e.slug))]
  .filter((e) => e.vibe)
  .slice(0, 4)

const root = ref<HTMLElement>()
const stage = ref<HTMLElement>()
const step = ref(0)
const lit = ref(0)
const current = computed(() => steps[step.value]!)
const chars = computed(() => [...current.value.vibe!.prompt])

useScrub(root, (p) => {
  const x = Math.min(steps.length - 0.001, p * steps.length)
  step.value = Math.floor(x)
  // 每一步前七成把字点亮，后三成留着看效果
  lit.value = reducedMotion() ? 1 : Math.min(1, ((x % 1) + 0.08) / 0.7)
})

let timer = 0
onMounted(() => {
  if (!reducedMotion()) timer = window.setInterval(() => !stage.value?.matches(':hover') && play(stage.value, current.value.trigger), 2200)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section ref="root" class="story" :style="{ height: `${steps.length * 90 + 100}vh` }">
    <div class="pin">
      <Transition name="swap" mode="out-in">
        <div :key="current.slug" class="say">
          <h2>{{ current.title }}</h2>
          <p :aria-label="current.vibe!.prompt">
            <span v-for="(c, i) in chars" :key="i" aria-hidden="true" :class="{ on: i < lit * chars.length }">{{ c }}</span>
          </p>
          <CopyButton class="copy" :text="current.vibe!.prompt" idle="复制描述词" />
        </div>
      </Transition>
      <div ref="stage" class="show">
        <Transition name="card">
          <LiveStage :key="current.slug" :slug="current.slug" class="live" />
        </Transition>
      </div>
      <ol class="dots" aria-hidden="true">
        <li v-for="(e, i) in steps" :key="e.slug" :class="{ on: i === step }"></li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.pin {
  position: sticky;
  top: 0;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: clamp(32px, 6vw, 96px);
  align-items: center;
  max-width: 1280px;
  height: 100vh;
  margin: 0 auto;
  padding: 72px 24px 24px;
}
h2 {
  margin: 0 0 20px;
  font-size: clamp(34px, 5vw, 68px);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.03em;
}
p {
  margin: 0 0 28px;
  font-size: clamp(16px, 1.55vw, 21px);
  line-height: 1.75;
}
p span {
  opacity: 0.22;
  transition: opacity 0.25s;
}
p .on {
  opacity: 1;
}
.copy {
  min-height: 44px;
  padding: 0 20px;
  font-size: 15px;
}
.show {
  position: relative;
  height: min(62vh, 560px);
}
.live {
  position: absolute;
  inset: 0;
  border-radius: 24px;
  background: var(--fx-surface);
}
.dots {
  position: absolute;
  right: 0;
  bottom: 5vh;
  left: 0;
  display: flex;
  justify-content: center;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dots li {
  width: 8px;
  height: 8px;
  border-radius: 8px;
  background: var(--fx-line);
  transition: width 0.4s var(--ease-out), background 0.4s;
}
.dots .on {
  width: 32px;
  background: var(--fx-accent);
}
.swap-enter-active {
  transition: opacity 0.35s, transform 0.6s var(--ease-out);
}
.swap-leave-active {
  transition: opacity 0.18s, transform 0.18s var(--ease-in);
}
.swap-enter-from {
  opacity: 0;
  transform: translateY(24px);
}
.swap-leave-to {
  opacity: 0;
  transform: translateY(-24px);
}
.card-enter-active,
.card-leave-active {
  transition: transform 0.7s var(--ease-out), opacity 0.4s;
}
.card-enter-from {
  opacity: 0;
  transform: translateY(40%) scale(0.92) rotate(4deg);
}
.card-leave-to {
  opacity: 0;
  transform: scale(0.88);
}
@media (max-width: 860px) {
  .pin {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 300px 1fr;
    gap: 24px;
    align-items: start;
    padding-top: 76px;
  }
  .show {
    order: -1;
    height: 300px;
  }
  h2 {
    margin-bottom: 10px;
  }
  p {
    margin-bottom: 16px;
    font-size: 15px;
    line-height: 1.6;
  }
}
@media (prefers-reduced-motion: reduce) {
  .swap-enter-active,
  .swap-leave-active,
  .card-enter-active,
  .card-leave-active {
    transition: none;
  }
}
</style>
