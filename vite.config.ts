import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 相对 base，便于部署到 GitHub Pages 的子路径
export default defineConfig({
  base: './',
  plugins: [react()],
  // 固定端口：scripts/smoke.mjs 与 scripts/shots.mjs 都指向 5178
  server: { port: 5178, strictPort: true },
  build: {
    target: 'es2022',
    cssTarget: 'chrome110',
  },
})
