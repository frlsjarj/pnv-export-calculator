import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Vercel's local dev server applies production CSP headers. Vite's React
  // refresh bootstrap is inline, so omit that plugin only in Vercel dev;
  // esbuild still transforms the TSX source.
  plugins: process.env.VERCEL === '1' ? [] : [react()],
})
