import { defineConfig } from 'vite';

// The Study Quest tracker: a second page, built after the game into dist/tracker/index.html (served at /tracker),
// with its scripts in dist/assets/ next to the game's. It never imports Phaser or game code.
export default defineConfig({
  publicDir: false,
  build: { outDir: 'dist', emptyOutDir: false, rollupOptions: { input: 'tracker/index.html' } },
});
