import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: { main: 'index.html', preview: 'preview.html' } } } as never,
  build: {
    lib: {
      entry: 'src/main.tsx',
      name: 'TobiDriveWidget',
      fileName: 'tobidrive-widget',
      formats: ['iife'],
    },
    rollupOptions: {
      external: [],
    },
  },
})
