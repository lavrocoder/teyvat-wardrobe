import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'docs',
    license: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'game-catalog', test: /game\.json$/ }],
        },
      },
    },
  },
})
