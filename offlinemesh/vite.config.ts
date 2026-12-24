// import react from '@vitejs/plugin-react'
// import tailwindcss from '@tailwindcss/vite'
// import { defineConfig } from 'vite'
// import { VitePWA } from 'vite-plugin-pwa'

// // https://vite.dev/config/
// export default defineConfig({
//   plugins: [
//     react(),
//     tailwindcss(),
//     VitePWA({
//       registerType: 'autoUpdate',
//       injectRegister: false,
//       includeAssets: ['favicon.ico', 'pwa-icon.svg', 'apple-touch-icon-180x180.png'],
//       manifest: {
//         name: 'OfflineMesh',
//         short_name: 'OfflineMesh',
//         description: 'An offline-first workspace for writing and organizing documents.',
//         start_url: '/',
//         scope: '/',
//         display: 'standalone',
//         theme_color: '#F6E8DB',
//         background_color: '#F6E8DB',
//         icons: [
//           { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
//           { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
//           { src: '/maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
//         ],
//       },
//       workbox: {
//         cleanupOutdatedCaches: true,
//         clientsClaim: true,
//         skipWaiting: true,
//         navigateFallback: '/index.html',
//         globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
//       },
//     }),
//   ],
// })



import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  server: {
    host: true,
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      devOptions: {
        enabled: true,
      },
      includeAssets: ['favicon.ico', 'pwa-icon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'OfflineMesh',
        short_name: 'OfflineMesh',
        description: 'An offline-first workspace for writing and organizing documents.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#F6E8DB',
        background_color: '#F6E8DB',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
    }),
  ],
})
