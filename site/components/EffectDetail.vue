<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { effects, loadDemoSource, loadSource, triggerText, type Effect } from '../registry'
import { vReveal } from '../reveal'
import { shelfHash } from '../shelf'
import CodeBlock from './CodeBlock.vue'
import LiveStage from './LiveStage.vue'

const props = defineProps<{ effect: Effect }>()
const at = effects.indexOf(props.effect)
const prev = effects[at - 1]
const next = effects[at + 1]
const source = ref('')
const demo = ref('')
const install = computed(
  () => `npm i fx-shelf\n\nimport { ${props.effect.name} } from 'fx-shelf'\nimport 'fx-shelf/style.css'`,
)

onMounted(async () => {
  const [a, b] = await Promise.all([loadSource(props.effect), loadDemoSource(props.effect)])
  source.value = a
  demo.value = b.replace(`./${props.effect.name}.vue`, 'fx-shelf').replace(/import (\w+) from 'fx-shelf'/, "import { $1 } from 'fx-shelf'").replace(/ data-fx-target/g, '')
})
</script>

<template>
  <a :href="shelfHash" class="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" /></svg>货架</a>
  <div class="head">
    <h1 :aria-label="effect.title"><span v-for="(c, i) in effect.title" :key="i" class="mask" aria-hidden="true"><span :style="{ '--i': i }">{{ c }}</span></span></h1>
    <p>{{ effect.summary }}</p>
  </div>

  <div class="show">
    <LiveStage :slug="effect.slug" class="stage" />
    <span class="how">{{ triggerText[effect.trigger] }}</span>
  </div>

  <section v-if="effect.vibe" v-reveal>
    <h2>描述词</h2>
    <CodeBlock :code="effect.vibe.prompt" :label="effect.vibe.term" wrap />
  </section>

  <div v-reveal class="cols">
    <CodeBlock :code="install" label="装包使用" />
    <CodeBlock :code="demo" label="示例写法" />
  </div>

  <section v-if="effect.props.length" v-reveal>
    <h2>参数</h2>
    <div class="scroll">
      <table>
        <thead>
          <tr><th>名称</th><th>类型</th><th>默认值</th><th>说明</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in effect.props" :key="p.name">
            <td><code>{{ p.name }}</code></td>
            <td><code>{{ p.type }}</code></td>
            <td><code>{{ p.default }}</code></td>
            <td>{{ p.desc }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section v-reveal>
    <h2>源码</h2>
    <CodeBlock :code="source" :label="`${effect.name}.vue`" />
  </section>

  <p class="note">
    {{ effect.added }} 收录。
    <template v-if="effect.source.url">
      灵感来自
      <a :href="effect.source.url" target="_blank" rel="noopener noreferrer">{{ effect.source.title }}</a>，代码为重新实现。
    </template>
  </p>

  <nav class="turn">
    <a v-if="prev" :href="`#/e/${prev.slug}`" class="prev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" /></svg>{{ prev.title }}</a>
    <a v-if="next" :href="`#/e/${next.slug}`" class="next">{{ next.title }}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></a>
  </nav>
</template>

<style scoped>
.back,
.turn a {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  text-decoration: none;
}
svg {
  width: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.5s var(--ease-spring);
}
.back:hover svg,
.prev:hover svg {
  transform: translateX(-6px);
}
.next:hover svg {
  transform: translateX(6px);
}
.turn {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 16px;
  margin-top: 96px;
  font-size: clamp(20px, 3vw, 34px);
  font-weight: 700;
}
.next {
  margin-left: auto;
}
.mask {
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
}
.mask > span {
  display: inline-block;
  animation: rise 0.8s var(--ease-out) calc(0.12s + var(--i) * 0.045s) backwards;
}
@keyframes rise {
  from {
    transform: translateY(105%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .mask > span {
    animation: none;
  }
}
.head {
  margin: 24px 0 40px;
}
h1 {
  margin: 0;
  font-size: clamp(40px, 7vw, 92px);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.04em;
}
.head p {
  margin: 16px 0 0;
  color: var(--muted);
  font-size: 17px;
}
h2 {
  margin: 80px 0 20px;
  font-size: 24px;
}
.show {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  view-transition-name: fx-stage;
  background: var(--fx-surface);
}
.stage {
  height: min(560px, 64vh);
}
.how {
  position: absolute;
  right: 16px;
  bottom: 12px;
  color: var(--muted);
  font-size: 13px;
  pointer-events: none;
}
.cols {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
  align-items: start;
  gap: 24px;
  margin-top: 24px;
}
.scroll {
  overflow-x: auto;
  border-radius: 16px;
  background: var(--fx-surface);
}
table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
}
th,
td {
  padding: 14px 20px;
  border-bottom: 1px solid var(--fx-line);
  text-align: left;
}
tr:last-child td {
  border-bottom: 0;
}
th {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
}
.note {
  color: var(--muted);
  font-size: 14px;
}
</style>
