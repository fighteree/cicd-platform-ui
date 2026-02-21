import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // 你的 dayjs 包发布内容里这几个 plugin 没有 *.js 平铺文件，
      // Element Plus 又固定 import 'dayjs/plugin/*.js'，这里用别名指向 ESM 版本的 index.js
      'dayjs/plugin/localeData.js': 'dayjs/esm/plugin/localeData/index.js',
      'dayjs/plugin/isSameOrAfter.js': 'dayjs/esm/plugin/isSameOrAfter/index.js',
      'dayjs/plugin/isSameOrBefore.js': 'dayjs/esm/plugin/isSameOrBefore/index.js'
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      },
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true
      }
    }
  }
})

