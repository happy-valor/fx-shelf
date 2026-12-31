export interface SwipePoint {
  id: number
  type: string
  x: number
  y: number
  t: number
}

export interface Swipe {
  /** 按下。blocked 为 true 表示按在了不该翻页的地方 */
  start(p: SwipePoint, blocked?: boolean): void
  end(p: SwipePoint): void
  /** 浏览器收走了手势（例如开始上下滚动） */
  cancel(id: number): void
  /** 刚翻过页：t 距离上次翻页不超过 400 毫秒 */
  justSwiped(t: number): boolean
}

interface Hold extends SwipePoint {
  blocked: boolean
}

const DIST = 56
const RATIO = 1.6
const SPAN = 700
const COOLDOWN = 400

/**
 * 手指横扫一下就是翻页：只管判定，事件由调用方喂进来。
 * onSwipe 返回 false 表示这次没翻过去（比如已经在头一页），那就不算「刚翻过页」
 */
export function createSwipe(onSwipe: (dir: 1 | -1) => boolean | void): Swipe {
  const holds = new Map<number, Hold>()
  // 这一串里按过不止一根手指：整串作废，等所有手指抬起才重新认
  let crowded = false
  let swipedAt = -Infinity
  return {
    start(p, blocked) {
      // 只有手指占坑：鼠标和笔本来就翻不了页，按着也不该把后面那一下手指挤废
      if (p.type !== 'touch') return
      if (holds.size && !holds.has(p.id)) crowded = true
      holds.set(p.id, { ...p, blocked: !!blocked })
    },
    end(p) {
      const from = holds.get(p.id)
      if (!from) return
      holds.delete(p.id)
      // 抬起的是最后一根手指，且中途没挤进别的手指，这一串才算数
      const solo = !holds.size && !crowded
      if (!holds.size) crowded = false
      if (!solo || from.blocked || from.type !== 'touch') return
      const dx = p.x - from.x
      const far = Math.abs(dx)
      // 1.6 用二进制存不精确，比值正好卡在线上的会被抹掉，所以留一点余量
      if (far < DIST || far + 1e-9 < Math.abs(p.y - from.y) * RATIO || p.t - from.t > SPAN) return
      // 手指往左划是下一页，往右划是上一页。
      // 只有真翻过去了才记这一刻：没翻成时后面跟来的点击不该被吞
      if (onSwipe(dx < 0 ? 1 : -1) !== false) swipedAt = p.t
    },
    cancel(id) {
      holds.delete(id)
      if (!holds.size) crowded = false
    },
    justSwiped: (t) => Math.abs(t - swipedAt) <= COOLDOWN,
  }
}
