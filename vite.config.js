import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        mlsUsDemo: resolve(import.meta.dirname, 'demo/mls-us/index.html'),
        mlsUsPlainDemo: resolve(import.meta.dirname, 'demo/mls-us-plain/index.html'),
        vmlsDemo: resolve(import.meta.dirname, 'demo/vmls/index.html'),
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5180,
    strictPort: true,
  },
})
