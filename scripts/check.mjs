// 验收：node scripts/check.mjs <slug...> | --all    全部通过退出码 0，否则 1
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { checkBrowser } from './check-browser.mjs'
import { checkStatic } from './check-static.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const slugs = args.includes('--all')
  ? readdirSync(`${root}src/effects`, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : args
if (!slugs.length) {
  console.error('用法：node scripts/check.mjs <slug...> | --all')
  process.exit(2)
}

function typecheck() {
  return new Promise((done) => {
    let out = ''
    const p = spawn(`${root}node_modules/.bin/vue-tsc`, ['--noEmit', '-p', 'tsconfig.json'], { cwd: root })
    p.stdout.on('data', (d) => (out += d))
    p.stderr.on('data', (d) => (out += d))
    p.on('close', (code) => done(code ? out.trim().split('\n').slice(0, 12) : []))
  })
}

const result = new Map(slugs.map((s) => [s, checkStatic(root, s)]))
// 静态检查没过的不进浏览器：里面可能有不该执行的代码
const queue = slugs.filter((s) => !result.get(s).errs.length)

async function browserStage() {
  if (!queue.length) return
  const server = await createServer({
    configFile: `${root}vite.site.config.ts`, root: `${root}site`, logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  })
  await server.listen()
  const base = `http://127.0.0.1:${server.httpServer.address().port}/`
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    // 先开一次，让 Vite 把依赖预打包完，免得中途整页刷新
    const warm = await browser.newPage()
    await warm.goto(base, { waitUntil: 'networkidle' })
    await warm.close()
    const work = [...queue]
    await Promise.all(Array.from({ length: Math.min(3, work.length) }, async () => {
      for (let s; (s = work.shift()); ) {
        const r = result.get(s)
        Object.assign(r, await checkBrowser(browser, base, r.meta, `${root}data/shots`))
      }
    }))
  } finally {
    await browser.close()
    await server.close()
  }
}

const [types] = await Promise.all([typecheck(), browserStage()])
let bad = types.length > 0
for (const [s, r] of result) {
  if (r.errs.length) bad = true
  console.log(r.errs.length ? `✗ ${s}\n${r.errs.map((e) => `    - ${e}`).join('\n')}` : `✓ ${s}（画面变化 ${r.info.diff} 像素）`)
}
if (types.length) console.log(`✗ 类型检查\n    ${types.join('\n    ')}`)
process.exit(bad ? 1 : 0)
