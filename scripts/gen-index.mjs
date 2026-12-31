// 由 meta.json 生成 src/index.ts，别手改 index.ts
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../src/', import.meta.url))
const metas = readdirSync(root + 'effects', { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => JSON.parse(readFileSync(`${root}effects/${d.name}/meta.json`, 'utf8')))
  .sort((a, b) => a.name.localeCompare(b.name))

const lines = metas.map((m) => `export { default as ${m.name} } from './effects/${m.slug}/${m.name}.vue'`)
writeFileSync(root + 'index.ts', `// 自动生成：npm run gen\n${lines.join('\n')}\n`)
console.log(`index.ts：${metas.length} 个组件`)
