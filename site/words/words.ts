/**
 * 视觉词：把「高级一点」换成 AI 听得懂的词。
 * 加一个词：这里加一条，再到 Specimen.vue 里写它打开后的样子（选择器 .on-<id>）。
 */
export interface Word {
  id: string
  name: string
  en: string
  /** 关键数值 */
  value: string
  /** 平时会怎么抱怨 */
  say: string
  /** 贴给 AI 的一句 */
  prompt: string
}

export const words: Word[] = [
  {
    id: 'space',
    name: '负空间',
    en: 'Negative Space',
    value: '组间 ≥ 3 × 组内',
    say: '全挤在一起',
    prompt: '相关的内容贴近（约 8px），不相关的拉开到 3 倍以上（24px 起），容器四周留白不小于组间距；不用分隔线。',
  },
  {
    id: 'scale',
    name: '字阶比',
    en: 'Type Scale',
    value: '大字 ÷ 正文 ≥ 4',
    say: '看不出哪个最重要',
    prompt: '每个区块只留一个最大的字，至少是正文的 4 倍；其余只用两档字号，靠粗细和深浅分主次。',
  },
  {
    id: 'block',
    name: '用块不用框',
    en: 'Tonal Layering',
    value: '边框 0',
    say: '到处都是框',
    prompt: '去掉边框和投影，用比底色深一点或浅一点的色块分区，相邻两层只差一档明度。',
  },
  {
    id: 'truncate',
    name: '文字截断',
    en: 'Text Truncation',
    value: '单行省略',
    say: '名字一长就撑乱',
    prompt: '列表里的长名称单行显示，放不下用省略号，悬停能看全文；金额和状态永远完整显示。',
  },
  {
    id: 'color',
    name: '克制色域',
    en: 'Monochromatic Accent',
    value: '强调色只给 1 处',
    say: '太花了',
    prompt: '一屏只留一个强调色，只给最想让人点的那个按钮；标签、图表、次要按钮全用文字色的深浅，不另外加颜色。',
  },
  {
    id: 'contrast',
    name: '对比度',
    en: 'Contrast',
    value: '≥ 4.5 : 1',
    say: '小字要凑近才看得清',
    prompt: '所有正文和说明文字与底色的对比度不低于 4.5:1，浅灰说明文字也要达标。',
  },
  {
    id: 'corner',
    name: '同心圆角',
    en: 'Corner Radius',
    value: '外 = 内 + 边距',
    say: '边角各长各的',
    prompt: '圆角只用三档；嵌套时外层圆角 = 内层圆角 + 内边距，让两条弧线同心。',
  },
  {
    id: 'tracking',
    name: '字距',
    en: 'Tracking',
    value: '大字 -0.04em',
    say: '大字松松垮垮',
    prompt: '40px 以上的大字字距收到 -0.03～-0.04em，12px 以下的小号英文大写放宽到 0.06em，正文不动。',
  },
  {
    id: 'optical',
    name: '光学对齐',
    en: 'Optical Alignment',
    value: '往尖头挪一点',
    say: '图标明明居中却像歪的',
    prompt: '图标按视觉重心对齐，不按外框居中：播放三角往尖头方向挪图标宽度的一成左右，图标和文字混排时微调到看着在一条线上。',
  },
  {
    id: 'nums',
    name: '等宽数字',
    en: 'Tabular Numerals',
    value: '每个数字一样宽',
    say: '数字一跳就左右晃',
    prompt: '会变化的数字和表格数字列加 font-variant-numeric: tabular-nums，右对齐，刷新时不左右晃。',
  },
  {
    id: 'states',
    name: '状态完整',
    en: 'Complete States',
    value: '加载也占原位',
    say: '一刷新就闪白、跳动',
    prompt: '默认、悬停、按下、聚焦、禁用、加载、空、出错都要做；加载时用骨架占住原来的尺寸，切换状态时布局不移动。',
  },
  {
    id: 'easing',
    name: '缓动曲线',
    en: 'Easing',
    value: '先快后慢 0.2 秒',
    say: '动起来很生硬',
    prompt: '滑块、进度、悬停这类小动作 0.2 秒左右，起步快、收尾慢（CSS 用 ease-out 一类的曲线）；大面积的移动放宽到 0.5 秒，都不要匀速。',
  },
]

/** 按页面类型搭好的几组 */
export const presets = [
  { name: '官网', ids: ['space', 'scale', 'color'] },
  { name: '后台', ids: ['truncate', 'contrast', 'nums', 'states'] },
  { name: 'App', ids: ['block', 'corner', 'optical', 'easing'] },
  { name: '全部', ids: words.map((w) => w.id) },
]

export const joinPrompt = (ids: string[]) =>
  `界面按下面几条来做：\n${words.filter((w) => ids.includes(w.id)).map((w, i) => `${i + 1}. ${w.name}（${w.en}）：${w.prompt}`).join('\n')}`
