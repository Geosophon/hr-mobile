import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import {pdfAssets} from './build/pdfAssets'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, process.cwd()).VITE_APP_CONTEXT_PATH,
  plugins: [vue(), pdfAssets()],
  server: {
    host: '0.0.0.0', port: 1240, strictPort: true,
    proxy: { '/hr/hr-server-test': { target: 'http://localhost:38083', changeOrigin: true } },
  },
  resolve: {
    dedupe: ['vue', 'pinia', 'vue-router', 'pdfjs-dist'],
    alias: {
      '@native': fileURLToPath(new URL('./src/native', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@hr-docs': fileURLToPath(new URL('../docs', import.meta.url)),
    },
  },
}))
