import { defineConfig } from 'vite';
import { cpSync, mkdirSync } from 'node:fs';

// Pages serves the repository root directly. Vite substitutes the TypeScript
// entry during development and builds, so both modes share the same HTML.
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [{
    name: 'agc-pages-entry',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace('<link rel="stylesheet" href="./play/game.css">', '')
          .replace(/src="\.\/play\/game\.js(?:\?[^"]*)?"/, 'src="/src/main.ts"');
      },
    },
  }, {
    name: 'agc-pages-output',
    apply: 'build',
    writeBundle() {
      mkdirSync('play', { recursive: true });
      cpSync('dist/play', 'play', { recursive: true });
      cpSync('public/audio', 'dist/public/audio', { recursive: true });
      cpSync('public/surfaces', 'dist/public/surfaces', { recursive: true });
    },
  }],
  build: {
    rollupOptions: {
      output: {
        entryFileNames: 'play/game.js',
        assetFileNames: 'play/game[extname]',
      },
    },
  },
});
