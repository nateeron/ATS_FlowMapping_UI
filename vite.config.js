import path from 'path'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Use cwd so when you run "npm run dev" from a path without #, Vite works
const root = process.cwd()

export default defineConfig({
  root,
  plugins: [react()],
  server: {
    port: 5173,
    fs: { strict: false },
  },
  resolve: {
    alias: {
      '@': path.resolve(root, 'src'),
    },
  },
})
