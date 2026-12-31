import type { Directive } from 'vue'
import { reducedMotion } from './useScrub'

const watching = new WeakMap<HTMLElement, IntersectionObserver>()

/** 滚到眼前才浮上来，只播一次 */
export const vReveal: Directive<HTMLElement> = {
  mounted(el) {
    if (reducedMotion()) return
    el.classList.add('reveal')
    const io = new IntersectionObserver(([e]) => {
      if (!e!.isIntersecting) return
      el.classList.add('in')
      io.disconnect()
    }, { threshold: 0.08 })
    io.observe(el)
    watching.set(el, io)
  },
  unmounted: (el) => watching.get(el)?.disconnect(),
}
