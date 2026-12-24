import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  build: { license: { fileName: 'THIRD-PARTY.md' } },
  plugins: [react()],
})
