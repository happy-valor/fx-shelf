import type { Effect } from './registry'

/** 替访客点一下、划一下，让没人操作的示例自己动起来 */
export function play(stage: Element | null | undefined, trigger: Effect['trigger']) {
  const el = stage?.querySelector<HTMLElement>('[data-fx-target]')
  if (!el) return
  if (trigger === 'click') {
    el.click()
    return
  }
  if (trigger !== 'move') return
  const box = el.getBoundingClientRect()
  const start = performance.now()
  const send = (type: string, x: number, y: number) =>
    el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerType: 'mouse' }))
  send('pointerenter', box.left, box.top + box.height / 2)
  const step = (t: number) => {
    const k = Math.min(1, (t - start) / 1600)
    if (!el.isConnected) return
    send('pointermove', box.left + box.width * k, box.top + box.height * (0.5 + 0.3 * Math.sin(k * 6)))
    if (k < 1) requestAnimationFrame(step)
    else send('pointerleave', box.right, box.top)
  }
  requestAnimationFrame(step)
}
