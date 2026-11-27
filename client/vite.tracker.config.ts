import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The Study Quest tracker: a second page, built after the game into dist/tracker/index.html (served at /tracker).
// Its own build because vite-plugin-singlefile inlines one page per build. It never imports Phaser or game code.
export default defineConfig({
  plugins: [viteSingleFile()],
  publicDir: false,
  build: { outDir: 'dist', emptyOutDir: false, rollupOptions: { input: 'tracker/index.html' } },
});
