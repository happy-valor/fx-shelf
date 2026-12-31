// 静态检查：文件齐不齐、meta 对不对、有没有联网或执行外来代码的写法
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { compileScript, parse } from 'vue/compiler-sfc'

export const CATEGORIES = ['按钮', '卡片', '文字', '数据', '背景', '列表', '导航', '加载', '反馈', '表单', '图片', '滚动']
export const TRIGGERS = ['move', 'hover', 'click', 'scroll', 'type', 'drag', 'press', 'loop', 'mount']
const MAX_LINES = 260

const BANNED = [
  [/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b/, '不许联网'],
  [/\b(eval|Function)\s*\(/, '不许动态执行代码'],
  [/\bimport\s*\(/, '不许动态 import'],
  [/\bimport\.meta\b/, '不许用 import.meta'],
  [/v-html|innerHTML|outerHTML|insertAdjacentHTML|document\.write/, '不许塞 HTML 字符串'],
  [/\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/, '不许存数据'],
  [/<\s*(iframe|object|embed|link|base)\b/i, '不许内嵌外部内容'],
  [/@import\b/, '不许 @import 样式'],
  [/\bconsole\s*\./, '不许留 console 输出'],
  [/(^|[\s;{])color:\s*var\(--fx-line\b/m, '--fx-line 太淡，不能当文字色，用 color-mix 把 --fx-ink 调淡'],
  [/<\s*teleport\b/i, '不许用 Teleport，浮层放在组件自己里面'],
  [/transition:\s*all\b/, 'transition 要写明属性，不许 all'],
]

function checkSfc(file, text, allowed, errs) {
  const { descriptor: d, errors } = parse(text, { filename: file })
  if (errors.length) return errs.push(`${file} 解析失败：${errors[0].message}`), null
  if (d.script || !d.scriptSetup || d.scriptSetup.lang !== 'ts') errs.push(`${file} 只能用一个 <script setup lang="ts">`)
  if (!d.template) errs.push(`${file} 缺 <template>`)
  if ([d.template, d.scriptSetup, ...d.styles, ...d.customBlocks].some((b) => b?.src)) errs.push(`${file} 不许用 src= 引外部文件`)
  if (d.customBlocks.length) errs.push(`${file} 不许有自定义块`)
  if (d.styles.some((s) => !s.scoped || s.lang)) errs.push(`${file} 样式必须是 <style scoped>，不用预处理器`)
  for (const [re, why] of BANNED) if (re.test(text)) errs.push(`${file} ${why}（匹配 ${re}）`)
  // 组件名当选择器（.row MyArrow {}）在浏览器里永远匹配不到，构建也不报错
  const css = d.styles.map((s) => s.content.replace(/\/\*[\s\S]*?\*\//g, '')).join('\n')
  const dead = css.match(/(?:^|[\s>+~,}])([A-Z][A-Za-z0-9]+)(?=[^{};]*\{)/)
  if (dead) errs.push(`${file} 样式里把组件名 ${dead[1]} 当选择器，不会生效；给组件加 class 再选`)
  const urls = (text.match(/(https?:)?\/\/[\w.-]+\.[a-z]{2,}/gi) ?? []).filter((u) => !u.includes('www.w3.org'))
  if (urls.length) errs.push(`${file} 不许出现外部网址：${urls[0]}`)
  const lines = text.split('\n').length
  if (lines > MAX_LINES) errs.push(`${file} 有 ${lines} 行，上限 ${MAX_LINES}`)
  if (!d.scriptSetup) return null
  try {
    const out = compileScript(d, { id: 'check' })
    for (const i of Object.values(out.imports ?? {}))
      if (!allowed.includes(i.source)) errs.push(`${file} 只能 import ${allowed.join('、')}，出现了 ${i.source}`)
    for (const m of d.scriptSetup.content.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) errs.push(`${file} 不许只为副作用 import ${m[1]}`)
    return Object.entries(out.bindings ?? {}).filter(([, t]) => t === 'props').map(([k]) => k)
  } catch (e) {
    errs.push(`${file} 编译失败：${e.message.split('\n')[0]}`)
    return null
  }
}

/** 组件里写死的颜色。允许：变量的后备值、遮罩、黑色半透明阴影、从变量转出来的颜色、画布里算出来的灰阶 */
function hardColor(text) {
  const rest = text
    .replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|^\s*\/\/.*$/gm, '')
    .replace(/var\(--fx-[a-z]+,\s*#[0-9a-f]+\)/gi, '')
    .replace(/^.*\bmask\b.*$/gm, '')
    .replace(/(url\(|href=")#[\w-]+/g, '')
    .replace(/rgba?\(\s*0[\s,]+0[\s,]+0\s*[/,][^)]*\)/g, '')
  return rest.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(\s*[\d.]+/i)?.[0]
}

function checkMeta(m, slug, errs) {
  const text = (k) => typeof m[k] === 'string' && m[k].trim()
  for (const k of ['name', 'title', 'summary', 'author', 'added']) if (!text(k)) errs.push(`meta.${k} 没填`)
  if (m.slug !== slug) errs.push(`meta.slug 应为 ${slug}`)
  if (!/^[A-Z][A-Za-z0-9]+$/.test(m.name ?? '')) errs.push('meta.name 要用 PascalCase')
  if (!CATEGORIES.includes(m.category)) errs.push(`meta.category 只能是：${CATEGORIES.join('、')}`)
  if (!TRIGGERS.includes(m.trigger)) errs.push(`meta.trigger 只能是：${TRIGGERS.join('、')}`)
  if (!/^\d{4}-\d\d-\d\d$/.test(m.added ?? '')) errs.push('meta.added 要写成 YYYY-MM-DD')
  if (!m.source || typeof m.source.url !== 'string' || (m.source.url && !/^https:\/\//.test(m.source.url))) errs.push('meta.source.url 要是 https 网址或空字符串')
  if (m.vibe && (!/^[^（）]+（[^（）]+）$/.test(m.vibe.term ?? '') || !(m.vibe.prompt?.length >= 50 && m.vibe.prompt.length <= 220))) errs.push('meta.vibe 要有「英文术语（中文译名）」和 50～220 字的描述词')
  if (!Array.isArray(m.props) || m.props.some((p) => ['name', 'type', 'default', 'desc'].some((k) => typeof p?.[k] !== 'string'))) errs.push('meta.props 每项要有 name/type/default/desc 四个字符串')
}

export function checkStatic(root, slug) {
  const dir = `${root}src/effects/${slug}`
  const errs = []
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug)) return { errs: [`slug 不合法：${slug}`] }
  if (!existsSync(`${dir}/meta.json`)) return { errs: [`缺 src/effects/${slug}/meta.json`] }
  let meta
  try {
    meta = JSON.parse(readFileSync(`${dir}/meta.json`, 'utf8'))
  } catch (e) {
    return { errs: [`meta.json 不是合法 JSON：${e.message}`] }
  }
  checkMeta(meta, slug, errs)
  const main = `${meta.name}.vue`
  const want = ['Demo.vue', main, 'meta.json'].sort().join('、')
  const have = readdirSync(dir).filter((f) => f !== '.DS_Store').sort().join('、')
  if (want !== have) return { errs: [...errs, `目录里应当正好是 ${want}，现在是 ${have}`] }

  const text = readFileSync(`${dir}/${main}`, 'utf8')
  const demo = readFileSync(`${dir}/Demo.vue`, 'utf8')
  const props = checkSfc(main, text, ['vue'], errs)
  checkSfc('Demo.vue', demo, ['vue', `./${main}`], errs)
  if (!/prefers-reduced-motion/.test(text)) errs.push(`${main} 要处理 prefers-reduced-motion`)
  if (!/var\(--fx-(ink|surface|line|accent)\b/.test(text)) errs.push(`${main} 颜色要用 --fx-ink / --fx-surface / --fx-line / --fx-accent 变量`)
  const hard = hardColor(text)
  if (hard) errs.push(`${main} 写死了颜色 ${hard}，改用 --fx-* 变量，或用 oklch(from var(--fx-accent) …) 转出来`)
  if (!/data-fx-target/.test(demo)) errs.push('Demo.vue 要给被操作的元素加 data-fx-target')
  if (props && Array.isArray(meta.props)) {
    const a = [...props].sort().join('、')
    const b = meta.props.map((p) => p.name).sort().join('、')
    if (a !== b) errs.push(`参数对不上：代码里是 ${a || '无'}，meta 里是 ${b || '无'}`)
  }
  return { errs, meta }
}
