/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Chemins relatifs : le build fonctionne aussi bien sur Vercel (à la racine)
  // que sur GitHub Pages (dans un sous-dossier /nom-du-repo/).
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    /*
     * PWA : génère le manifeste (nom, icônes, couleurs → app installable sur l'écran
     * d'accueil) et un « service worker » qui met tous les fichiers de l'app en cache :
     * après la première visite, l'app s'ouvre même sans connexion.
     */
    VitePWA({
      // Nouvelle version déployée → mise à jour silencieuse au prochain lancement
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Muscu — carnet de séances',
        short_name: 'Muscu',
        description: 'Note tes séances de musculation, même hors connexion.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#09090b',
        theme_color: '#6366f1',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
