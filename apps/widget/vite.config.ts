import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/widget/' : '/',
  build: {
    outDir: '../web/public/widget',
    emptyOutDir: true,
    rollupOptions: {
      input: { main: 'index.html' },
    },
  },
}))
