import { onBeforeUnmount, onMounted, type Ref } from 'vue'

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 把一段长区块的滚动进度（0 到 1）平滑地交给回调；区块不在屏幕里时不跑 */
export function useScrub(root: Ref<HTMLElement | undefined>, apply: (p: number) => void) {
  let raf = 0
  let now = -1
  let io: IntersectionObserver | undefined

  function target() {
    const box = root.value!.getBoundingClientRect()
    return Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight)))
  }
  function tick() {
    const to = target()
    const next = now < 0 || reducedMotion() ? to : now + (to - now) * 0.14
    const value = Math.abs(to - next) < 0.0004 ? to : next
    if (value !== now) apply((now = value))
    raf = requestAnimationFrame(tick)
  }
  onMounted(() => {
    apply((now = target()))
    io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e!.isIntersecting) raf = requestAnimationFrame(tick)
    })
    io.observe(root.value!)
  })
  onBeforeUnmount(() => {
    io?.disconnect()
    cancelAnimationFrame(raf)
  })
}
