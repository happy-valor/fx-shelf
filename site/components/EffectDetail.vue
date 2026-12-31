<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { loadDemoSource, loadSource, triggerText, type Effect } from '../registry'
import CodeBlock from './CodeBlock.vue'
import LiveStage from './LiveStage.vue'

const props = defineProps<{ effect: Effect }>()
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
  <a href="#/" class="back">返回列表</a>
  <div class="head">
    <h1>{{ effect.title }}</h1>
    <p>{{ effect.summary }}</p>
  </div>

  <div class="show">
    <LiveStage :slug="effect.slug" class="stage" />
    <span class="how">{{ triggerText[effect.trigger] }}看效果</span>
  </div>

  <section v-if="effect.vibe">
    <h2>描述词</h2>
    <p class="note">贴给任何 AI 编程助手，不用这个库也能做出差不多的效果。</p>
    <CodeBlock :code="effect.vibe.prompt" :label="effect.vibe.term" wrap />
  </section>

  <div class="cols">
    <CodeBlock :code="install" label="装包使用" />
    <CodeBlock :code="demo" label="示例写法" />
  </div>

  <section v-if="effect.props.length">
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

  <section>
    <h2>源码</h2>
    <p class="note">不想装包就复制这一个文件，它只依赖 Vue。</p>
    <CodeBlock :code="source" :label="`${effect.name}.vue`" />
  </section>

  <p class="note">
    {{ effect.added }} 收录。
    <template v-if="effect.source.url">
      灵感来自
      <a :href="effect.source.url" target="_blank" rel="noopener noreferrer">{{ effect.source.title }}</a>，代码为重新实现。
    </template>
  </p>
</template>

<style scoped>
.back {
  color: var(--muted);
}
.head {
  margin: 12px 0 20px;
}
h1 {
  margin: 0;
  font-size: 32px;
  line-height: 1.3;
}
.head p {
  margin: 4px 0 0;
  color: var(--muted);
}
h2 {
  margin: 36px 0 10px;
  font-size: 18px;
}
.show {
  position: relative;
  overflow: hidden;
  border-radius: 14px;
  background: var(--fx-surface);
}
.stage {
  height: min(460px, 60vh);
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
  gap: 16px;
  margin-top: 16px;
}
.scroll {
  overflow-x: auto;
  border-radius: 10px;
  background: var(--fx-surface);
}
table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
}
th,
td {
  padding: 10px 14px;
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
