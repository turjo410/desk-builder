import { defineConfig } from 'vite';

// Relative base so the built game runs from any subfolder (itch.io HTML5 embed).
export default defineConfig({
  base: './',
  build: {
    assetsInlineLimit: 0,
  },
});
