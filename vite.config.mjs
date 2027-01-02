import { defineConfig } from 'vite';
import { cpSync, mkdirSync } from 'node:fs';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [{
    name: 'agc-campus-entry',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        if (!context.filename.endsWith('campus-tour/index.html')) return html;
        return html
          .replace('src="./play/campusTour.js"', 'src="./src/main.ts"');
      },
    },
  }, {
    name: 'agc-pages-output',
    apply: 'build',
    writeBundle() {
      mkdirSync('campus-tour/play', { recursive: true });
      cpSync('dist/campus-tour/play', 'campus-tour/play', { recursive: true });
      mkdirSync('dist/shared', { recursive: true });
      cpSync('shared/audio', 'dist/shared/audio', { recursive: true });
      cpSync('shared/textures', 'dist/shared/textures', { recursive: true });
    },
  }],
  build: {
    modulePreload: false,
    rollupOptions: {
      input: {
        home: 'index.html',
        surviveHunt: 'survive-hunt/index.html',
        campusTour: 'campus-tour/index.html',
      },
      output: {
        entryFileNames: chunk => chunk.name === 'surviveHunt' ? 'survive-hunt/play/[name].js' : 'campus-tour/play/[name].js',
        assetFileNames: asset => asset.names.includes('surviveHunt.css') || asset.names.includes('AGC-gate.png') ? 'survive-hunt/play/[name][extname]' : 'campus-tour/play/[name][extname]',
      },
    },
  },
});
