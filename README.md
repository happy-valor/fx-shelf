# fx-shelf 动效货架

**[在线看效果](https://happy-valor.github.io/fx-shelf/)**

Vue 3 动效组件。装包即用，也可以在展示页里直接复制单个组件的源码（每个组件只有一个文件，只依赖 Vue）。

## 使用

```bash
npm i fx-shelf
```

```vue
<script setup lang="ts">
import { MagneticButton } from 'fx-shelf'
import 'fx-shelf/style.css'
</script>

<template>
  <MagneticButton :strength="0.4">预约参观</MagneticButton>
</template>
```

换颜色只要改 4 个 CSS 变量，深色主题同理：

```css
:root {
  --fx-ink: #16181d;     /* 文字、深色块 */
  --fx-surface: #ffffff; /* 卡片底色 */
  --fx-line: #d9dce1;    /* 边框 */
  --fx-accent: #e5482d;  /* 强调色 */
}
```

所有组件都会照顾系统的「减弱动态效果」设置。没有测过服务端渲染（Nuxt）。

## 描述词

每个效果都配了一段 Vibe Coding 描述词：业内通用的英文术语，加上触发方式、幅度、时长和约束。在展示页点「复制描述词」，贴给任何 AI 编程助手就能做出差不多的效果，不装这个库也行。

## 视觉词

把「高级一点」换成 AI 听得懂的词：[12 个视觉词](https://happy-valor.github.io/fx-shelf/#/words)，点一个，示例界面当场变一次，选好后一键复制合并的描述词。词条在 `site/words/words.ts`。

## 参与开发

```bash
npm install
npm run dev                          # 展示页
npm run check -- magnetic-button     # 验收单个组件，要装有 Chrome
npm run check -- --all
```

每个效果放在 `src/effects/<slug>/`，正好三个文件：组件本体、`Demo.vue`、`meta.json`。验收会真的打开浏览器操作一遍，检查画面有没有变化、「减弱动态效果」下停没停、卸载后有没有残留、手机宽度会不会溢出。

部分组件由 AI 根据公开文章的创意重新实现，灵感出处写在各自的 `meta.json` 和展示页里。

## 许可证

MIT
