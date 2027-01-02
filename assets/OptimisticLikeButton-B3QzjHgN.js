var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 初始赞数；乐观更新时加一或减一，失败时退回点击前数值 */
    count?: number
    /** 初始是否已赞 */
    liked?: boolean
    /** 模拟请求结果的毫秒数，控制乐观状态停留多久 */
    duration?: number
    /** 是否让本次请求失败，用于演示退回 */
    failure?: boolean
  }>(),
  { count: 128, liked: false, duration: 900, failure: false },
)

const baseLiked = ref(props.liked)
const baseCount = ref(Math.max(0, props.count))
// 乐观目标；null 表示没有在途请求，显示已确认的状态
const target = ref<boolean | null>(null)
const shownLiked = computed(() => target.value ?? baseLiked.value)

// baseCount 始终对应 baseLiked 那个状态的赞数，乐观状态只是临时 ±1
function countFor(liked: boolean) {
  return baseCount.value + (liked ? 1 : 0) - (baseLiked.value ? 1 : 0)
}

// 数字槽：displayIn 是当前值，displayOut 是滑出去的旧值
const displayIn = ref(String(baseCount.value))
const displayOut = ref('')
const rollUp = ref(true)
const rollSeq = ref(0)
// 撤销线阶段：0 不显示，1 从右往左擦过，2 淡出
const undoPhase = ref(0)

const reduced = ref(false)
let mql: MediaQueryList | undefined
let reqToken = 0
const timers: number[] = []

function later(fn: () => void, ms: number) {
  timers.push(window.setTimeout(fn, ms))
}

// 槽宽按新旧两个值里较大的位数预留，避免按钮被撑开
const slotWidth = computed(() => \`\${Math.max(displayIn.value.length, displayOut.value.length)}ch\`)

function setNum(next: number) {
  const text = String(Math.max(0, next))
  if (text === displayIn.value) return
  // 减弱动态时不挂旧数字，直接显示新值
  if (reduced.value) {
    displayIn.value = text
    return
  }
  rollUp.value = next > Number(displayIn.value)
  displayOut.value = displayIn.value
  displayIn.value = text
  rollSeq.value += 1
  const seq = rollSeq.value
  later(() => {
    if (rollSeq.value === seq) displayOut.value = ''
  }, 300)
}

function startUndo() {
  undoPhase.value = 1
  later(() => {
    if (undoPhase.value === 1) undoPhase.value = 2
  }, 320)
  later(() => {
    if (undoPhase.value === 2) undoPhase.value = 0
  }, 540)
}

function onClick() {
  // 每次点击换一个新令牌，旧请求回来时被忽略，动画只朝最新目标播放
  reqToken += 1
  const token = reqToken
  // 退回动画被新点击打断：撤销线立即淡出
  if (undoPhase.value === 1) undoPhase.value = 2
  const next = !shownLiked.value
  target.value = next
  const nextNum = countFor(next)
  // 取消赞会让数字小于 0 时显示 0，只切换状态，不播放负数滚动
  if (nextNum >= 0) setNum(nextNum)
  later(() => settle(token), props.duration)
}

function settle(token: number) {
  // 令牌和最新 reqToken 不符说明期间又有点击，本次结果作废
  if (token !== reqToken) return
  const liked = target.value ?? baseLiked.value
  target.value = null
  if (props.failure) {
    setNum(countFor(baseLiked.value))
    startUndo()
  } else {
    baseCount.value = Math.max(0, countFor(liked))
    baseLiked.value = liked
  }
}

function onMotionChange() {
  reduced.value = mql?.matches ?? false
}

onMounted(() => {
  mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.value = mql.matches
  mql.addEventListener('change', onMotionChange)
})

onBeforeUnmount(() => {
  mql?.removeEventListener('change', onMotionChange)
  timers.forEach((t) => window.clearTimeout(t))
  timers.length = 0
})
<\/script>

<template>
  <button
    type="button"
    class="fx-like"
    :class="{ 'fx-like--on': shownLiked }"
    :aria-pressed="shownLiked"
    :aria-label="\`\${shownLiked ? '已点赞' : '点赞'}，\${displayIn}\`"
    @click="onClick"
  >
    <span class="fx-like__heart" aria-hidden="true">
      <span class="fx-like__ring"></span>
      <span class="fx-like__core"></span>
      <span class="fx-like__fill"><i></i></span>
    </span>
    <span class="fx-like__numwrap">
      <span
        class="fx-like__slot"
        :class="rollUp ? 'fx-like__slot--up' : 'fx-like__slot--down'"
        :style="{ width: slotWidth }"
        aria-hidden="true"
      >
        <span v-if="rollSeq > 0" class="fx-like__num fx-like__num--in" :key="\`in-\${rollSeq}\`">{{ displayIn }}</span>
        <span v-else class="fx-like__num" :key="\`in-\${rollSeq}\`">{{ displayIn }}</span>
        <span v-if="displayOut" class="fx-like__num fx-like__num--out" :key="\`out-\${rollSeq}\`">{{ displayOut }}</span>
      </span>
      <span
        class="fx-like__undo"
        :class="{ 'fx-like__undo--sweep': undoPhase === 1, 'fx-like__undo--fade': undoPhase === 2 }"
        aria-hidden="true"
      ></span>
    </span>
  </button>
</template>

<style scoped>
.fx-like {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 16px 34px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 999px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  font: inherit;
  font-size: 28px;
  line-height: 1.2;
  cursor: pointer;
  transition: background-color 0.18s ease, transform 0.12s ease;
}
.fx-like:hover { background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff)); }
.fx-like:active { transform: scale(0.97); }
.fx-like:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 3px; }

/* 心形：外层文字色剪影 + 内层底色剪影挖空出轮廓 + 强调色从尖端升起填充 */
.fx-like__heart {
  position: relative;
  flex: none;
  width: 24px;
  height: 22px;
  --fx-like-outline: path('M12 18.5 C6.24 13.94 3.6 10.74 3.6 7.7 C3.6 5.3 5.44 3.3 7.6 3.3 C9.44 3.3 11.2 4.5 12 6.1 C12.8 4.5 14.56 3.3 16.4 3.3 C18.56 3.3 20.4 5.3 20.4 7.7 C20.4 10.74 17.76 13.94 12 18.5 Z');
}
.fx-like__ring, .fx-like__core, .fx-like__fill { position: absolute; inset: 0; }
.fx-like__ring {
  background: color-mix(in srgb, var(--fx-ink, #16181d) 60%, var(--fx-surface, #fff));
  clip-path: path('M12 20.5 C4.8 14.8 1.5 10.8 1.5 7 C1.5 4 3.8 1.5 6.5 1.5 C8.8 1.5 11 3 12 5 C13 3 15.2 1.5 17.5 1.5 C20.2 1.5 22.5 4 22.5 7 C22.5 10.8 19.2 14.8 12 20.5 Z');
  transition: background-color 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-like__core, .fx-like__fill { clip-path: var(--fx-like-outline); }
.fx-like__core { background: var(--fx-surface, #fff); }
.fx-like__fill i {
  position: absolute;
  inset: 0;
  background: var(--fx-accent, #e5482d);
  /* 填充块贴在心形底部，translateY(100%) 即退到尖端下方 */
  transform: translateY(100%);
  transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-like--on .fx-like__ring { background: var(--fx-accent, #e5482d); }
.fx-like--on .fx-like__fill i { transform: translateY(0); }

.fx-like__numwrap { position: relative; }
.fx-like__slot {
  position: relative;
  display: block;
  height: 1.2em;
  overflow: hidden;
  font-variant-numeric: tabular-nums;
}
.fx-like__num { position: absolute; left: 0; top: 0; white-space: nowrap; }
.fx-like__num--in, .fx-like__num--out {
  animation-duration: 0.26s;
  animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
  animation-fill-mode: both;
}
.fx-like__slot--up .fx-like__num--in { animation-name: fx-like-in-up; }
.fx-like__slot--up .fx-like__num--out { animation-name: fx-like-out-up; }
.fx-like__slot--down .fx-like__num--in { animation-name: fx-like-in-down; }
.fx-like__slot--down .fx-like__num--out { animation-name: fx-like-out-down; }
@keyframes fx-like-in-up { from { transform: translateY(100%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
@keyframes fx-like-out-up { from { transform: translateY(0); opacity: 1 } to { transform: translateY(-100%); opacity: 0 } }
@keyframes fx-like-in-down { from { transform: translateY(-100%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
@keyframes fx-like-out-down { from { transform: translateY(0); opacity: 1 } to { transform: translateY(100%); opacity: 0 } }

.fx-like__undo {
  position: absolute;
  left: 0;
  bottom: -5px;
  width: 100%;
  height: 2px;
  background: var(--fx-line, #d9dce1);
  transform: scaleX(0);
  transform-origin: right center;
  transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease;
}
.fx-like__undo--sweep { transform: scaleX(1); }
.fx-like__undo--fade { transform: scaleX(1); opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .fx-like, .fx-like__ring, .fx-like__fill i, .fx-like__undo { transition: none; }
  .fx-like__num--in, .fx-like__num--out { animation: none; }
}
</style>
`;export{e as default};