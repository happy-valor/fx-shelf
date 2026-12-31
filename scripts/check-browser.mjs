// 浏览器检查：真打开、真操作，看有没有动、卸载后有没有残留
import { mkdirSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'

const MIN_DIFF = 60 // 前后截图至少差这么多像素才算「动了」
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function diff(a, b) {
  const x = PNG.sync.read(a), y = PNG.sync.read(b)
  if (x.width !== y.width || x.height !== y.height) return Infinity
  let n = 0
  for (let i = 0; i < x.data.length; i += 4)
    if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 24) n++
  return n
}

/** 记下全局监听、定时器、逐帧回调的增减，卸载后要回到原样 */
function instrument() {
  const live = new Set(), intervals = new Set()
  const w = (window.__fx = { frames: 0, state: () => ({ listeners: live.size, intervals: intervals.size }) })
  const ids = new WeakMap()
  let next = 0
  const key = (t, type, fn, o) => {
    if (fn && !ids.has(fn)) ids.set(fn, ++next)
    return `${t === window ? 'w' : 'd'}:${type}:${fn && ids.get(fn)}:${!!(typeof o === 'object' ? o?.capture : o)}`
  }
  for (const t of [window, document]) {
    const add = t.addEventListener.bind(t), remove = t.removeEventListener.bind(t)
    t.addEventListener = (type, fn, o) => {
      const k = key(t, type, fn, o)
      live.add(k)
      if (o?.once) add(type, () => live.delete(k), o)
      o?.signal?.addEventListener('abort', () => live.delete(k))
      add(type, fn, o)
    }
    t.removeEventListener = (type, fn, o) => (live.delete(key(t, type, fn, o)), remove(type, fn, o))
  }
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (cb) => (w.frames++, raf(cb))
  const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window)
  window.setInterval = (...a) => { const id = si(...a); intervals.add(id); return id }
  window.clearInterval = (id) => (intervals.delete(id), ci(id))
}

async function open(browser, base, slug, opts, errs, tag) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 520 }, ...opts })
  await ctx.route((u) => u.hostname !== '127.0.0.1' && u.protocol.startsWith('http'), (r) => {
    errs.push(`${tag}访问了外部网址 ${r.request().url().slice(0, 80)}`)
    return r.abort()
  })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errs.push(`${tag}页面报错：${e.message.split('\n')[0]}`))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('[Vue warn]')) errs.push(`${tag}控制台：${m.text().split('\n')[0].slice(0, 200)}`)
  })
  await page.addInitScript(instrument)
  await page.goto(`${base}#/bare/`)
  await page.waitForSelector('[data-stage]', { state: 'attached' })
  await sleep(150)
  const before = await page.evaluate(() => window.__fx.state())
  await page.evaluate((s) => { location.hash = `#/bare/${s}` }, slug)
  await page.waitForSelector('[data-fx-target]', { timeout: 15000 })
  return { ctx, page, before }
}

/** 记住和起始画面差得最多的那一帧：涟漪、扫光这类一闪而过的，等播完再截就看不到了 */
function tracker(base, shot) {
  const t = { max: 0, frame: base, async look() {
    const now = await shot(), n = diff(base, now)
    if (n > t.max) Object.assign(t, { max: n, frame: now })
  } }
  return t
}

/** 按触发方式操作一遍，返回变化最大的一帧和它的差异 */
async function act(page, trigger, shot, keep) {
  const target = page.locator('[data-fx-target]').first()
  if (trigger === 'mount') {
    const first = await shot()
    keep(first)
    const t = tracker(first, shot)
    for (let i = 0; i < 6; i++) { await sleep(150); await t.look() }
    return t
  }
  await sleep(900) // 等入场动画播完，下面量的才是操作带来的变化
  const base = await shot()
  keep(base)
  const box = await target.boundingBox()
  if (!box) throw new Error('data-fx-target 元素看不见')
  if (trigger === 'hover' || trigger === 'move') {
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 6 })
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.7, { steps: 6 })
  } else if (trigger === 'click') await target.click()
  else if (trigger === 'press') {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
  } else if (trigger === 'drag') return drag(page, box, base, shot)
  else if (trigger === 'scroll') {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, 260)
  } else if (trigger === 'type') { await target.click(); await page.keyboard.type('hello 123', { delay: 40 }) }
  const t = tracker(base, shot)
  for (let i = 0; i < 8; i++) { await t.look(); await sleep(110) }
  if (trigger === 'press') { await sleep(900); await t.look(); await page.mouse.up() }
  return t
}

/** 按住往右下、再往左下拖，拖着的时候也要看得到变化 */
async function drag(page, box, base, shot) {
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  const t = tracker(base, shot)
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (const [dx, dy] of [[60, 45], [-70, 45]]) {
    await page.mouse.move(x + dx, y + dy, { steps: 10 })
    await sleep(150)
    await t.look()
  }
  await page.mouse.up()
  await sleep(200)
  return t
}

export async function checkBrowser(browser, base, meta, shotDir) {
  const errs = [], info = {}
  const { slug, trigger } = meta
  mkdirSync(shotDir, { recursive: true })

  const normal = async () => {
    const { ctx, page, before } = await open(browser, base, slug, {}, errs, '')
    const shot = () => page.screenshot()
    const seen = await act(page, trigger, shot, (b) => writeFileSync(`${shotDir}/${slug}-before.png`, b))
    info.diff = seen.max
    writeFileSync(`${shotDir}/${slug}.png`, seen.frame)
    if (info.diff < MIN_DIFF) errs.push(`按「${trigger}」操作后画面几乎没变（差 ${info.diff} 像素，至少要 ${MIN_DIFF}）`)
    if (['click', 'type', 'press'].includes(trigger)) {
      const ok = await page.locator('[data-fx-target]').first().evaluate((el) => {
        const sel = 'a[href],button,input,textarea,select,[tabindex]:not([tabindex="-1"])'
        return el.matches(sel) || !!el.querySelector(sel)
      })
      if (!ok) errs.push('data-fx-target 用键盘按 Tab 到不了，换成 button 或加 tabindex')
    }
    await page.evaluate(() => { location.hash = '#/bare/' })
    await sleep(1000)
    const f0 = await page.evaluate(() => window.__fx.frames)
    await sleep(400)
    const after = await page.evaluate(() => ({ ...window.__fx.state(), frames: window.__fx.frames }))
    if (after.listeners > before.listeners) errs.push(`卸载后还留着 ${after.listeners - before.listeners} 个 window/document 监听`)
    if (after.intervals > before.intervals) errs.push('卸载后还有 setInterval 没清')
    if (after.frames - f0 > 3) errs.push('卸载后 requestAnimationFrame 还在循环')
    await ctx.close()
  }

  const reduced = async () => {
    const { ctx, page } = await open(browser, base, slug, { reducedMotion: 'reduce' }, errs, '[减弱动态] ')
    await sleep(1200)
    const a = await page.screenshot()
    await sleep(700)
    const n = diff(a, await page.screenshot())
    if (n > MIN_DIFF) errs.push(`系统开了「减弱动态效果」时还在自己动（差 ${n} 像素）`)
    await ctx.close()
  }

  const phone = async () => {
    const { ctx, page } = await open(browser, base, slug, { viewport: { width: 375, height: 700 }, colorScheme: 'dark' }, errs, '[手机宽度] ')
    await sleep(700)
    const w = await page.evaluate(() => document.scrollingElement.scrollWidth)
    const h = await page.evaluate(() => Math.round(document.querySelector('[data-stage]').firstElementChild.getBoundingClientRect().height))
    if (h > 300) errs.push(`示例在窄屏下高 ${h}px，展示卡片只放得下 300px，要减少内容或压低高度`)
    if (w > 375) errs.push(`375px 宽的手机上横向溢出到 ${w}px`)
    writeFileSync(`${shotDir}/${slug}-phone-dark.png`, await page.screenshot())
    await ctx.close()
  }

  /** 展示页卡片里的样子：同样的宽高、白底，给看图把关用 */
  const card = async () => {
    const { ctx, page } = await open(browser, base, slug, { viewport: { width: 380, height: 320 }, deviceScaleFactor: 2 }, errs, '[卡片] ')
    await page.addStyleTag({ content: 'body{background:var(--fx-surface)} [data-stage]{padding:10px 20px!important;overflow:hidden;height:100vh}' })
    await sleep(700)
    writeFileSync(`${shotDir}/${slug}-card.png`, await page.screenshot())
    await ctx.close()
  }

  const names = ['正常', '减弱动态', '手机', '卡片']
  const res = await Promise.allSettled([normal(), reduced(), phone(), card()])
  res.forEach((r, i) => r.status === 'rejected' && errs.push(`${names[i]}检查没跑完：${String(r.reason.message).split('\n')[0]}`))
  return { errs: [...new Set(errs)], info }
}
