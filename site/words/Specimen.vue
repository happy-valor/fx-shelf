<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Cover from './Cover.vue'

defineProps<{ on: string[] }>()

const songs = [
  { name: '末班地铁', by: '第七月台', from: '夜行集', long: 251, tags: ['城市', '合成器'], hue: '#ff7a45' },
  { name: '海边没信号', by: '第七月台', from: '夜行集', long: 197, tags: ['慢歌', '吉他'], hue: '#5fc9c1' },
]
const queues = [
  [
    ['凌晨三点的便利店（巡演现场 · 加长混音版）', '7:41', '现场'],
    ['晚风借过', '3:11', '新歌'],
    ['旧伞', '4:26', '无损'],
  ],
  [
    ['给楼下那只橘猫写的一首很短很短的歌（小样）', '1:19', '小样'],
    ['夏天剩半瓶', '3:52', '新歌'],
    ['环线', '5:07', '无损'],
  ],
]
const speeds = ['1×', '1.5×', '2×']
const BARS = 56

const at = ref(0)
const set = ref(0)
const speed = ref(0)
const playing = ref(false)
const loading = ref(false)
const time = ref(71)
const fans = ref(11071)
const song = computed(() => songs[at.value]!)
const done = computed(() => time.value / song.value.long)
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
// 每首歌一条固定的波形
const wave = computed(() => Array.from({ length: BARS }, (_, i) => 22 + 78 * Math.abs(Math.sin(i * 0.55 + at.value * 2) * Math.cos(i * 0.21 + at.value))))

let wait = 0
function more() {
  if (loading.value) return
  loading.value = true
  wait = window.setTimeout(() => {
    set.value = 1 - set.value
    loading.value = false
  }, 1000)
}
function skip() {
  at.value = 1 - at.value
  time.value = at.value ? 118 : 71
}

const loops: number[] = []
onMounted(() => {
  const every = (ms: number, run: () => void) => loops.push(window.setInterval(() => document.hidden || run(), ms))
  every(500, () => {
    if (playing.value) time.value = time.value >= song.value.long ? 0 : time.value + [0.5, 0.75, 1][speed.value]!
    fans.value = 10400 + Math.floor(Math.random() * 1300)
  })
  every(2600, () => (speed.value = (speed.value + 1) % 3))
  every(4200, more)
  every(9400, skip)
})
onBeforeUnmount(() => {
  loops.forEach(clearInterval)
  clearTimeout(wait)
})
</script>

<template>
  <div class="sp" :class="on.map((id) => `on-${id}`)" :style="{ '--hue': song.hue }">
    <div class="aura" aria-hidden="true"><Transition name="cv"><Cover :key="at" :kind="at" still /></Transition></div>
    <div :key="on.length" class="sweep" aria-hidden="true"></div>
    <div class="now">
      <div class="cover"><Transition name="cv"><Cover :key="at" :kind="at" /></Transition><svg class="grain" aria-hidden="true"><filter id="cv-grain"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 -.12" /></filter><rect width="100%" height="100%" filter="url(#cv-grain)" /></svg></div>
      <div class="info">
        <b class="title">{{ song.name }}</b>
        <span class="note">{{ song.by }} · {{ song.from }}</span>
        <span class="tags"><i v-for="t in song.tags" :key="t">{{ t }}</i></span>
      </div>
    </div>

    <div class="play">
      <div class="wave"><i v-for="(h, i) in wave" :key="i" :class="{ past: i / BARS < done }" :style="{ height: `${h}%` }"></i></div>
      <div class="time"><span>{{ clock(time) }} / {{ clock(song.long) }}</span><span class="note">{{ fans.toLocaleString('en-US') }} 人在听</span></div>
      <div class="ctl">
        <button type="button" class="go" :aria-label="playing ? '暂停' : '播放'" @click="playing = !playing">
          <svg v-if="playing" class="stop" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l14-8z" /></svg>
        </button>
        <button type="button" class="skip" aria-label="下一首" @click="skip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l10-7zM17 5h2.5v14H17z" /></svg></button>
        <div class="speed" :style="{ '--at': speed }">
          <i></i>
          <button v-for="(s, i) in speeds" :key="s" type="button" @click="speed = i">{{ s }}</button>
        </div>
      </div>
    </div>

    <div class="next">
      <div class="top"><b>接下来</b><button type="button" class="more" @click="more">换一批</button></div>
      <div class="list" :class="{ loading }">
        <div v-for="q in queues[set]" :key="q[0]" class="row">
          <span class="name" :title="q[0]">{{ q[0] }}</span><span class="tag">{{ q[2] }}</span><span class="len">{{ q[1] }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 不加任何类时，就是没说清楚要求、AI 随手给的样子 */
.sp {
  --edge: color-mix(in srgb, var(--fx-ink) 36%, transparent);
  --note: color-mix(in srgb, var(--fx-ink) 40%, transparent);
  --soft: color-mix(in srgb, var(--fx-ink) 7%, transparent);
  --move: 0.65s linear;
  position: relative;
  isolation: isolate;
  width: 100%;
  padding: 12px;
  overflow: hidden;
  border: 1px solid var(--edge);
  border-radius: 4px;
  background: var(--fx-surface);
  font-family: -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-variant-numeric: proportional-nums;
  font-size: 15px;
  line-height: 1.45;
}
.sp,
.sp > :not(.sweep),
.sp > :not(.aura) * {
  transition: padding 0.7s var(--ease-out), margin 0.7s var(--ease-out), gap 0.7s var(--ease-out), border-color 0.4s, border-radius 0.7s var(--ease-out),
    background-color 0.4s, color 0.4s, box-shadow 0.6s, width 0.7s var(--ease-out), height 0.7s var(--ease-out), font-size 0.7s var(--ease-out),
    letter-spacing 0.7s var(--ease-out), opacity 0.6s;
}
/* 封面的光漫到整张卡片上 */
.aura {
  position: absolute;
  z-index: -1;
  inset: -30%;
  opacity: 0;
  filter: blur(56px) saturate(1.3) brightness(0.62);
}
:root[data-theme='light'] .aura {
  filter: blur(60px) saturate(1.5) brightness(1.5);
}
.aura > * {
  position: absolute;
  inset: 0;
}
.sweep {
  position: absolute;
  z-index: 3;
  inset: 0;
  background: linear-gradient(105deg, transparent 38%, rgb(255 255 255 / 0.13) 50%, transparent 62%) 0 / 300% 100%;
  animation: sweep 0.95s var(--ease-out) both;
  pointer-events: none;
}
@keyframes sweep {
  from { background-position: 100% 0; }
  to { background-position: 0 0; opacity: 0; }
}
button {
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}
.now {
  display: flex;
  gap: 10px;
  align-items: center;
}
.cover {
  position: relative;
  flex: none;
  width: 116px;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 24px;
}
.cover > * {
  position: absolute;
  inset: 0;
}
.cover .grain { width: 100%; height: 100%; opacity: 0.16; will-change: transform; }
.cv-enter-active,
.cv-leave-active {
  transition: opacity 0.9s, transform 1.1s var(--ease-out);
}
.cv-enter-from { opacity: 0; transform: scale(1.18); }
.cv-leave-to { opacity: 0; }
.info {
  display: grid;
  gap: 4px;
  justify-items: start;
  min-width: 0;
}
.title {
  font-size: 18px;
  line-height: 1.12;
  white-space: nowrap;
}
.note { color: var(--note); }
.tags { display: flex; gap: 6px; }
.tags i,
.tag {
  padding: 1px 8px;
  border-radius: 2px;
  background: #12b8a6;
  color: #06231f;
  font-size: 13px;
  font-style: normal;
  white-space: nowrap;
}
.tags i:last-child,
.row:nth-child(2) .tag { background: #ff4f9a; color: #2b0616; }
.row:nth-child(3) .tag { background: #ffd21f; color: #2b2300; }

.play {
  margin-top: 8px;
  padding: 8px;
  border: 1px solid var(--edge);
  border-radius: 18px;
}
.wave {
  display: flex;
  gap: 3px;
  align-items: center;
  height: 54px;
}
.sp .wave i {
  flex: 1;
  border-radius: 3px;
  background: color-mix(in srgb, #6a3df0 60%, transparent);
  transition: height var(--move), background-color 0.3s, box-shadow 0.4s;
}
.sp .wave i:nth-child(3n) { background: color-mix(in srgb, #12b8a6 60%, transparent); }
.sp .wave .past { background: #ff4f9a; }
.sp .wave .past:nth-child(3n) { background: #ffd21f; }
.time { display: flex; justify-content: space-between; margin-top: 6px; }
.ctl { display: flex; gap: 8px; align-items: center; margin-top: 6px; }
.go,
.skip { display: grid; flex: none; place-items: center; border-radius: 50%; }
.go { width: 56px; height: 56px; background: #ffd21f; color: #2b2300; }
.skip { width: 44px; height: 44px; background: #6a3df0; color: #fff; }
.ctl svg { width: 20px; fill: currentColor; }
.sp .go svg { width: 28px; translate: -4px 0; transition: translate 0.4s var(--ease-spring); }
.sp .go .stop { translate: none; }
.speed {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 54px);
  margin-left: auto;
  padding: 4px;
  border: 1px solid var(--edge);
  border-radius: 2px;
}
.sp .speed i {
  position: absolute;
  inset: 4px auto 4px 4px;
  width: 54px;
  border-radius: 16px;
  background: #12b8a6;
  transform: translateX(calc(var(--at) * 100%));
  transition: transform var(--move), background-color 0.4s, border-radius 0.7s;
}
.speed button { position: relative; min-height: 32px; padding: 0; }
.next { margin-top: 8px; }
.top { display: flex; align-items: center; justify-content: space-between; }
.more {
  min-height: 34px;
  padding: 0 14px;
  border: 1px solid var(--edge);
  border-radius: 17px;
  background: #ff4f9a;
  color: #2b0616;
}
.list { margin-top: 6px; }
.row {
  display: grid;
  grid-template-columns: auto auto 1fr;
  gap: 10px;
  align-items: center;
  padding: 6px;
  border: 1px solid var(--edge);
}
.row + .row { border-top: 0; }
.name { max-width: 200px; }
.len { text-align: right; }
/* 没做加载状态：内容直接没了，下面跟着往上跳 */
.sp:not(.on-states) .loading .row { display: none; }
.sp:not(.on-states) .loading::after { content: '加载中...'; }

/* —— 下面每一段是一个词 —— */
.on-space { padding: clamp(18px, 2vw, 28px); }
.on-space .now { gap: 26px; }
.on-space .info { gap: 10px; }
.on-space .play { margin-top: 20px; padding: 16px 20px; }
.on-space .time { margin-top: 12px; }
.on-space .ctl { gap: 12px; margin-top: 10px; }
.on-space .next { margin-top: 18px; }
.on-space .list { margin-top: 8px; }
.on-space .row { padding: 8px 14px; }

.on-scale .cover { width: clamp(124px, 12vw, 164px); }
.on-scale .title { font-size: clamp(38px, 4.5vw, 64px); }
.on-scale .note { font-size: 14px; }
.on-scale .tags i,
.on-scale .tag { font-size: 12px; }
.on-scale .row { font-size: 14px; }

.on-block { --edge: transparent; --soft: color-mix(in srgb, var(--fx-ink) 9%, transparent); box-shadow: 0 40px 90px -30px color-mix(in srgb, var(--hue) 45%, transparent); }
.on-block .aura { opacity: 0.55; }
:root[data-theme='light'] .on-block .aura { opacity: 0.42; }
.on-block .cover { box-shadow: 0 18px 44px -8px rgb(0 0 0 / 0.55); }
.on-block .play { background: var(--soft); }
.on-block .speed { background: var(--soft); }
.on-block .row:nth-child(odd) { background: var(--soft); }

.on-truncate .row { grid-template-columns: minmax(0, 1fr) auto 3.2em; }
.on-truncate .name { max-width: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.on-color .tags i,
.on-color .row .tag,
.on-color .more,
.on-color .skip { background: color-mix(in srgb, var(--fx-ink) 13%, transparent); color: var(--fx-ink); }
.sp.on-color .wave i,
.sp.on-color .wave i:nth-child(3n) { background: color-mix(in srgb, var(--fx-ink) 22%, transparent); }
.sp.on-color .wave .past,
.sp.on-color .wave .past:nth-child(3n) { background: var(--fx-ink); }
.on-color .go { background: var(--hue); color: #1a0d08; box-shadow: 0 10px 34px -6px var(--hue); }
.sp.on-color .speed i { background: color-mix(in srgb, var(--fx-ink) 20%, transparent); }

.on-contrast { --note: color-mix(in srgb, var(--fx-ink) 74%, transparent); }

.on-corner { border-radius: 30px; }
.on-corner .cover { border-radius: 18px; }
.on-corner .play { border-radius: 18px; }
.on-corner .speed { border-radius: 12px; }
.on-corner .speed i { border-radius: 8px; }
.on-corner .tags i,
.on-corner .tag { border-radius: 6px; }
.on-corner .more { border-radius: 12px; }
.on-corner .row { border-radius: 12px; }

.on-tracking .title { letter-spacing: -0.05em; }
.on-tracking .tags i,
.on-tracking .tag { letter-spacing: 0.06em; }

.sp.on-optical .go svg:not(.stop) { translate: 2px 0; }

.on-nums { font-variant-numeric: tabular-nums; }

.sp.on-states button { transition: transform 0.5s var(--ease-spring), filter 0.2s var(--ease-out), background-color 0.35s, color 0.35s, border-radius 0.55s; }
.sp.on-states button:hover { filter: brightness(1.15); }
.sp.on-states button:active { transform: scale(0.93); }
.on-states .loading .row > * {
  border-radius: 6px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--fx-ink) 14%, transparent) 30%, color-mix(in srgb, var(--fx-ink) 30%, transparent) 50%, color-mix(in srgb, var(--fx-ink) 14%, transparent) 70%) 0 / 300% 100%;
  color: transparent;
  animation: shine 1.1s linear infinite;
  transition: none;
}
@keyframes shine {
  from { background-position: 100% 0; }
  to { background-position: 0 0; }
}

.on-easing { --move: 0.24s var(--ease-out); }
.sp.on-easing .wave i { transition: height 0.5s var(--ease-out), background-color 0.2s; }

@media (prefers-reduced-motion: reduce) {
  .sweep { display: none; }
  .sp, .sp * { transition: none !important; animation: none !important; }
}
</style>
