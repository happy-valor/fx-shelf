/**
 * 翻页那一下把页面上所有逐帧脚本停住，翻完接着跑：十几个示例同时在画，翻页就会掉帧。
 * 只在展示页里用，组件库不受影响。
 */
const next = window.requestAnimationFrame.bind(window)
const drop = window.cancelAnimationFrame.bind(window)
const held = new Map<number, FrameRequestCallback>()
let frozen = false
let id = -1

window.requestAnimationFrame = (cb) => {
  if (!frozen) return next(cb)
  held.set(--id, cb)
  return id
}
window.cancelAnimationFrame = (n) => {
  if (!held.delete(n)) drop(n)
}

export const freeze = () => void (frozen = true)
export function thaw() {
  frozen = false
  const list = [...held.values()]
  held.clear()
  list.forEach((cb) => next(cb))
}
/** 等 n 帧，不受定格影响 */
export const frames = async (n: number) => {
  while (n-- > 0) await new Promise((r) => next(r))
}
