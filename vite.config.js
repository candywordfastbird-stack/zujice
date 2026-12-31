import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: './',
  server: {
    host: true,
    port: 5199
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096
  }
})
