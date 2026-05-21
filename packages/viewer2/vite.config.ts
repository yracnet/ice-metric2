import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import pages from 'vite-plugin-pages'
import path from 'node:path'
// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@ctx': path.resolve(__dirname, 'src/context'),
    },
  },
  plugins: [
    react(),
    pages({
      dirs: ['src/pages'],
    }),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
