import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'Estudio TDA',
        short_name: 'Estudio TDA',
        description: 'Practicá lectura y memoria con tus propios apuntes.',
        lang: 'es',
        display: 'standalone',
        start_url: '/',
        background_color: '#f8f7f4',
        theme_color: '#3b6fd8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // pdf.js and its worker are large; cache them too so PDFs open offline.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        globPatterns: ['**/*.{js,mjs,css,html,png,svg,webmanifest}'],
      },
    }),
  ],
})
