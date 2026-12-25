import { defineConfig } from 'vite'

export default defineConfig({
  // Chemins relatifs : le jeu marche aussi dans un sous-dossier (GitHub Pages).
  base: './',
  build: {
    rollupOptions: {
      input: ['index.html', 'inspection.html'],
    },
  },
})
