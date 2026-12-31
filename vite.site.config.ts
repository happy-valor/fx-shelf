import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  root: 'site',
  base: './', // 相对路径：放到任何子目录都能打开
  plugins: [vue()],
  build: {
    outDir: '../site-dist',
    emptyOutDir: true,
    cssMinify: false, // 压缩器会丢掉带变量的 backdrop-filter，磨砂效果就没了
  },
})
