import { computed, reactive } from 'vue'

function read() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '')
  return { category: q.get('c') ?? '', query: q.get('q') ?? '', page: Math.max(1, Number(q.get('p')) || 1) }
}

/** 货架翻到哪了：写进网址，刷新、后退、看完详情回来都还在原来那页 */
export const shelf = reactive({ ...read(), revealed: false })

export const shelfHash = computed(() => {
  const q = new URLSearchParams()
  if (shelf.category) q.set('c', shelf.category)
  if (shelf.query) q.set('q', shelf.query)
  if (shelf.page > 1) q.set('p', String(shelf.page))
  return `#/${q.size ? `?${q}` : ''}`
})

export const syncFromUrl = () => Object.assign(shelf, read())
