import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ base: './', plugins: [react()], server: { proxy: { '/ollama': { target: 'http://localhost:11434', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/ollama/, '') } } }, test: { include: ['src/**/*.test.ts'] } })
