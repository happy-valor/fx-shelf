var e=`<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 密码内容，支持 v-model */
    modelValue?: string
    /** 相邻字符切换的间隔毫秒数 */
    staggerMs?: number
    /** 单个字符和眼睛图标的切换时长毫秒数 */
    transitionMs?: number
    /** 字符逐位切换的起始方向 */
    revealDirection?: 'right' | 'left'
    /** 掩码状态显示的单个字符 */
    maskChar?: string
  }>(),
  { modelValue: '', staggerMs: 45, transitionMs: 260, revealDirection: 'right', maskChar: '•' },
)

const emit = defineEmits<{ 'update:modelValue': [string] }>()

// data-fx-target 这类外部属性要落在眼睛按钮上，落进根节点会被当成整行输入区
defineOptions({ inheritAttrs: false })

const revealed = ref(false)
const chars = computed(() => [...props.modelValue].map((ch, i) => ({ ch, i })))
const len = computed(() => chars.value.length)

// 字符多时压缩间隔，让整段切换不超过 600ms
const stagger = computed(() =>
  len.value <= 1 ? 0 : Math.min(props.staggerMs, (600 - props.transitionMs) / (len.value - 1)),
)

// 明文从波峰来的一侧进入、掩码往反方向退；反向切换时整套位移跟着反向
const sign = computed(() => (props.revealDirection === 'right' ? 1 : -1))

// 播放顺序随显隐翻转：退回掩码时从另一端起步，波向才不会和进场那趟撞在一起
function wave(i: number) {
  const fromRight = (props.revealDirection === 'right') === revealed.value
  return fromRight ? len.value - 1 - i : i
}
<\/script>

<template>
  <div
    class="fx-pw"
    :class="{ 'is-revealed': revealed }"
    :style="{ '--pw-s': sign, '--pw-t': \`\${transitionMs}ms\` }"
  >
    <span class="fx-pw__field" aria-hidden="true">
      <span v-for="c in chars" :key="c.i" class="fx-pw__cell">
        <!-- 明文留在文档流里撑宽度，掩码绝对居中，两种状态的槽位一样宽 -->
        <span
          class="fx-pw__ch fx-pw__ch--plain"
          :style="{ transitionDelay: \`\${wave(c.i) * stagger}ms\` }"
          >{{ c.ch }}</span
        >
        <span
          class="fx-pw__ch fx-pw__ch--mask"
          :style="{ transitionDelay: \`\${wave(c.i) * stagger}ms\` }"
          >{{ maskChar }}</span
        >
      </span>
      <!-- 真正的编辑入口，透明盖在显示层上，键盘照常输入 -->
      <input
        class="fx-pw__input"
        type="password"
        autocomplete="current-password"
        spellcheck="false"
        aria-label="密码"
        :value="modelValue"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
    </span>
    <button
      type="button"
      class="fx-pw__eye"
      :aria-pressed="revealed"
      :aria-label="revealed ? '隐藏密码' : '显示密码'"
      v-bind="$attrs"
      @click="revealed = !revealed"
    >
      <span class="fx-pw__lid fx-pw__lid--top" aria-hidden="true"></span>
      <span class="fx-pw__lid fx-pw__lid--bottom" aria-hidden="true"></span>
      <span class="fx-pw__pupil" aria-hidden="true"></span>
    </button>
  </div>
</template>

<style scoped>
.fx-pw {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  padding: 10px 10px 10px 14px;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 10px;
  background: var(--fx-surface, #fff);
  color: var(--fx-ink, #16181d);
  transition: border-color var(--pw-t, 260ms) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-pw:focus-within {
  border-color: var(--fx-accent, #e5482d);
}
.fx-pw__field {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 3ch;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}
.fx-pw__cell {
  position: relative;
  display: inline-block;
}
.fx-pw__ch {
  transition-property: opacity, transform;
  transition-duration: var(--pw-t, 260ms);
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-pw__ch--plain {
  opacity: 0;
  transform: translateX(calc(var(--pw-s, 1) * 6px));
}
.fx-pw__ch--mask {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}
.fx-pw.is-revealed .fx-pw__ch--plain {
  opacity: 1;
  transform: none;
}
.fx-pw.is-revealed .fx-pw__ch--mask {
  opacity: 0;
  transform: translateX(calc(var(--pw-s, 1) * -6px));
}
.fx-pw__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: transparent;
  caret-color: transparent;
  font: inherit;
  cursor: text;
}
.fx-pw__input:focus-visible {
  outline: none;
}
.fx-pw__eye {
  position: relative;
  flex: none;
  width: 38px;
  height: 34px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--fx-ink, #16181d);
  cursor: pointer;
  transition: transform 160ms ease;
}
.fx-pw__eye:hover {
  transform: scale(1.06);
}
.fx-pw__eye:active {
  transform: scale(0.96);
}
.fx-pw__eye:focus-visible {
  outline: 2px solid var(--fx-accent, #e5482d);
  outline-offset: 2px;
}
/* 上下眼睑各是半个椭圆只剩一条外凸描边，中线对齐后各自上下让开 */
.fx-pw__lid {
  position: absolute;
  top: 50%;
  left: 8px;
  right: 8px;
  height: 5px;
  margin-top: -2.5px;
  box-sizing: border-box;
  border: 2px solid transparent;
  border-radius: 50%;
  transition: transform var(--pw-t, 260ms) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-pw__lid--top {
  border-top-color: currentColor;
  transform: translateY(1.5px);
}
.fx-pw__lid--bottom {
  border-bottom-color: currentColor;
  transform: translateY(-1.5px);
}
.fx-pw.is-revealed .fx-pw__lid--top {
  transform: translateY(-2.5px);
}
.fx-pw.is-revealed .fx-pw__lid--bottom {
  transform: translateY(2.5px);
}
.fx-pw__pupil {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 6px;
  height: 6px;
  margin: -3px 0 0 -3px;
  border-radius: 50%;
  background: currentColor;
  transform: scale(0);
  transition: transform var(--pw-t, 260ms) cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fx-pw.is-revealed .fx-pw__pupil {
  transform: scale(1);
}
@media (prefers-reduced-motion: reduce) {
  /* 显隐照样瞬间切换，内容和功能都在，只是没有过程 */
  .fx-pw,
  .fx-pw__ch,
  .fx-pw__lid,
  .fx-pw__pupil,
  .fx-pw__eye {
    transition: none;
  }
  .fx-pw__ch,
  .fx-pw__lid,
  .fx-pw__pupil,
  .fx-pw__eye:hover,
  .fx-pw__eye:active {
    transform: none;
  }
}
</style>
`;export{e as default};