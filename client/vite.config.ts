/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// `npm run build` -> dist/index.html plus hashed files in dist/assets/ (served by Cloudflare Pages).
// Phaser and Supabase get their own files: they rarely change, so after a deploy players keep them cached
// and only download the game code. Rarely used parts (hidden cities, trials, the Duel Pit, cinematics...)
// are separate files loaded on demand and fetched in the background once the world is running (src/lazy.ts).
export default defineConfig({
  test: { setupFiles: ['src/test-setup.ts'] },
  build: {
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
});
