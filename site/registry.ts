import type { Component } from 'vue'

export interface Effect {
  slug: string
  name: string
  title: string
  category: string
  trigger: 'move' | 'hover' | 'click' | 'scroll' | 'type' | 'drag' | 'press' | 'loop' | 'mount'
  summary: string
  props: { name: string; type: string; default: string; desc: string }[]
  /** 描述词：术语，加一段能直接贴给 AI 的话 */
  vibe?: { term: string; prompt: string }
  source: { title: string; url: string; license: string }
  author: string
  added: string
}

const metas = import.meta.glob<Effect>('../src/effects/*/meta.json', { eager: true, import: 'default' })
const demos = import.meta.glob<Component>('../src/effects/*/Demo.vue', { import: 'default' })
const sources = import.meta.glob<string>('../src/effects/*/*.vue', { query: '?raw', import: 'default' })

const dir = (slug: string) => `../src/effects/${slug}`

/** 新加的排前面，同一天的按名字排，顺序固定 */
export const effects = Object.values(metas).sort(
  (a, b) => b.added.localeCompare(a.added) || a.slug.localeCompare(b.slug),
)

export const loadDemo = (slug: string) => demos[`${dir(slug)}/Demo.vue`]
export const loadSource = (e: Effect) => sources[`${dir(e.slug)}/${e.name}.vue`]!()
export const loadDemoSource = (e: Effect) => sources[`${dir(e.slug)}/Demo.vue`]!()

export const triggerText: Record<Effect['trigger'], string> = {
  move: '移动指针',
  hover: '悬停',
  click: '点击',
  scroll: '滚动',
  type: '输入文字',
  drag: '按住拖动',
  press: '按住不放',
  loop: '自动播放',
  mount: '出现时播放',
}
