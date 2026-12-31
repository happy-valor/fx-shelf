var e=`<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** 要显示的数字 */
    value: number
    /** 每一位滚动的毫秒数 */
    duration?: number
    /** 相邻两位的错开时间，单位毫秒 */
    stagger?: number
  }>(),
  { duration: 700, stagger: 50 },
)

// 从低位往高位编 key：99 变 100 时个位还是个位，不会整排重来
const chars = computed(() => {
  const list = [...props.value.toLocaleString('en-US')]
  return list.map((char, i) => ({ char, key: list.length - i, digit: /\\d/.test(char) }))
})
<\/script>

<template>
  <span class="fx-roll" role="text" :aria-label="value.toLocaleString('en-US')">
    <span v-for="c in chars" :key="\`\${c.key}-\${c.digit}\`" class="fx-roll__cell" aria-hidden="true">
      <span
        v-if="c.digit"
        class="fx-roll__strip"
        :style="{
          transform: \`translateY(\${-Number(c.char) * 10}%)\`,
          transitionDuration: \`\${duration}ms\`,
          transitionDelay: \`\${(c.key - 1) * stagger}ms\`,
        }"
      >
        <span v-for="n in 10" :key="n">{{ n - 1 }}</span>
      </span>
      <template v-else>{{ c.char }}</template>
    </span>
  </span>
</template>

<style scoped>
.fx-roll {
  display: inline-flex;
  color: var(--fx-ink, #16181d);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.fx-roll__cell {
  height: 1.2em;
  overflow: hidden;
}
.fx-roll__strip {
  display: grid;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.2, 0.9, 0.25, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fx-roll__strip {
    transition: none;
  }
}
</style>
`;export{e as default};