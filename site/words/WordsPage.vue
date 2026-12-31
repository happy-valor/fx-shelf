<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import CopyButton from '../components/CopyButton.vue'
import { reducedMotion } from '../useScrub'
import Specimen from './Specimen.vue'
import WordTile from './WordTile.vue'
import { joinPrompt, presets, words } from './words'

const fromUrl = new URLSearchParams(location.hash.split('?')[1] ?? '').get('on')
const known = (ids: string[]) => ids.filter((id) => words.some((w) => w.id === id))
const on = ref<string[]>(fromUrl === null ? [] : known(fromUrl.split('.')))
const raw = ref(false)
const shown = computed(() => (raw.value ? [] : on.value))
const isPreset = (ids: string[]) => ids.length === on.value.length && ids.every((id) => on.value.includes(id))

// 第一次进来自己点亮三个，让人看懂这块能点；一动手就停
let timers: number[] = []
const settle = () => timers.forEach(clearTimeout)
onMounted(() => {
  if (fromUrl !== null) return
  const first = presets[0]!.ids
  if (reducedMotion()) on.value = [...first]
  else timers = first.map((id, i) => window.setTimeout(() => (on.value = [...on.value, id]), 900 + i * 800))
})
onBeforeUnmount(settle)

function toggle(id: string) {
  settle()
  on.value = on.value.includes(id) ? on.value.filter((x) => x !== id) : [...on.value, id]
}
function use(ids: string[]) {
  settle()
  on.value = [...ids]
}
// 抓住指针：界面变形时手指或鼠标不会滑出按钮
function hold(e: PointerEvent) {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  raw.value = true
}
watch(on, (ids) => history.replaceState(history.state, '', `#/words?on=${ids.join('.')}`))
</script>

<template>
  <div class="words">
    <header>
      <h1>视觉词</h1>
      <div class="bar">
        <button v-for="p in presets" :key="p.name" type="button" :aria-pressed="isPreset(p.ids)" @click="use(p.ids)">{{ p.name }}</button>
        <button type="button" :disabled="!on.length" @click="use([])">清空</button>
        <button
          type="button"
          class="raw"
          :disabled="!on.length"
          :title="on.length ? '' : '还没点亮任何词'"
          @pointerdown="hold"
          @pointerup="raw = false"
          @pointercancel="raw = false"
          @contextmenu.prevent
          @keydown.space.prevent="raw = true"
          @keyup.space="raw = false"
          @blur="raw = false"
        >
          按住看原样
        </button>
        <CopyButton class="copy" :text="joinPrompt(on)" idle="复制描述词" :disabled="!on.length" />
      </div>
    </header>
    <div class="split">
      <div class="left"><Specimen :on="shown" /></div>
      <div class="tiles">
        <WordTile v-for="w in words" :key="w.id" :word="w" :on="on.includes(w.id)" @toggle="toggle(w.id)" />
      </div>
    </div>
  </div>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 32px;
  margin: -12px 0 24px;
}
h1 {
  margin: 0;
  font-size: clamp(36px, 4vw, 52px);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.04em;
}
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.bar button:not(.copy) {
  min-height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: none;
  cursor: pointer;
  transition: background 0.18s var(--ease-out), color 0.18s, transform 0.5s var(--ease-spring);
}
.bar button:not(.copy):hover:not(:disabled) {
  background: var(--fill-2);
}
.bar button:not(.copy):active:not(:disabled) {
  transform: scale(0.94);
}
.bar button[aria-pressed='true'],
.bar button[aria-pressed='true']:hover:not(:disabled):not(.copy) {
  background: var(--fx-ink);
  color: var(--page);
}
.bar .raw {
  touch-action: none;
  user-select: none;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.copy {
  min-height: 40px;
  margin-left: 8px;
}
.copy:not(:disabled):not(.ok) {
  background: var(--fx-accent);
  color: #16181d;
}
.split {
  display: grid;
  grid-template-columns: minmax(0, 11fr) minmax(0, 10fr);
  gap: clamp(24px, 3vw, 44px);
  align-items: start;
}
.left {
  position: sticky;
  z-index: 2;
  top: 72px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
@media (max-width: 860px) {
  header {
    margin-top: -8px;
  }
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
  /* 手机上把界面缩小吸在顶上，点下面的词时看得到它变 */
  .left {
    top: 56px;
    margin: 0 -24px;
    padding: 8px 24px 16px;
    background: var(--page);
  }
  .left > .sp {
    zoom: 0.52;
  }
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
