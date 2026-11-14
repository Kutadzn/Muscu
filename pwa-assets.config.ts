import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

/** Régénère les icônes PNG à partir du logo SVG : `npx pwa-assets-generator` */
export default defineConfig({
  preset: minimal2023Preset,
  images: ['public/favicon.svg'],
})
