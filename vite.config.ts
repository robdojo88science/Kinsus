import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: process.env.GITHUB_ACTIONS === 'true' ? '/' + (process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'Kinsus') + '/' : './',
  plugins: [tailwindcss()],
})
