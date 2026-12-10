import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Tableau de bord Muscu, sur ordinateur.
 *
 * `@` et `@nutrition` pointent vers le code de l'app, avec les memes noms que
 * chez elle : les calculs (volume, 1RM, records, semaines, tendance du poids)
 * sont les memes des deux cotes, jamais recopies. `~` est le code du tableau
 * de bord lui-meme.
 *
 * Les en-tetes de securite de vercel.json sont rejoues par `vite preview`
 * (pas en dev : le serveur de dev injecte des scripts en ligne).
 */
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf-8')) as {
  headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
};
const productionHeaders = Object.fromEntries(
  (vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? [])
    .filter((h) => h.key !== 'Strict-Transport-Security')
    // En local on sert en http : la montee forcee en https casserait tout.
    .map((h) => [h.key, h.value.replace(/;\s*upgrade-insecure-requests/, '')]),
);

export default defineConfig({
  plugins: [react()],
  server: { port: 5178, strictPort: true },
  preview: { port: 4178, strictPort: true, headers: productionHeaders },
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./src', import.meta.url)),
      '@nutrition': fileURLToPath(new URL('../src/apps/nutrition', import.meta.url)),
      '@': fileURLToPath(new URL('../src', import.meta.url)),
    },
  },
});
