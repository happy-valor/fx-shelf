import { onBeforeUnmount, ref } from 'vue'

/** 复制按钮的文字状态：复制 → 已复制 → 过一会儿变回去 */
export function useCopy(idle: string) {
  const label = ref(idle)
  let timer: ReturnType<typeof setTimeout> | undefined
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      label.value = '已复制'
    } catch {
      label.value = '复制失败'
    }
    clearTimeout(timer)
    timer = setTimeout(() => (label.value = idle), 1600)
  }
  onBeforeUnmount(() => clearTimeout(timer))
  return { label, copy }
}
