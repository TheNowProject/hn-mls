import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// Vite maps only /ihanoi/ to ihanoi/index.html; serve the same page at /ihanoi.
function ihanoiWithoutSlash() {
  const rewrite = (req, _res, next) => {
    if (req.url === '/ihanoi' || req.url?.startsWith('/ihanoi?')) req.url = req.url.replace('/ihanoi', '/ihanoi/')
    next()
  }
  return {
    name: 'ihanoi-without-slash',
    configureServer: (server) => { server.middlewares.use(rewrite) },
    configurePreviewServer: (server) => { server.middlewares.use(rewrite) },
  }
}

export default defineConfig({
  plugins: [react(), ihanoiWithoutSlash()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        ihanoi: resolve(import.meta.dirname, 'ihanoi/index.html'),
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
