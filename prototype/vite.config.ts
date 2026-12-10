import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  root: resolve(__dirname),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@proto': resolve(__dirname, 'src')
    }
  },
  server: {
    port: 5180,
    strictPort: false
  },
  build: {
    outDir: resolve(__dirname, '../dist-prototype'),
    emptyOutDir: true
  }
})
