import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const page = (name: string) => resolve(import.meta.dirname, name);

export default defineConfig({
  plugins: [vue()],
  publicDir: '../../public',
  server: { port: 5173 },
  // the board's legacy styles, src/pp/styles, refer to $images
  resolve: { alias: { $images: resolve(import.meta.dirname, '../../public/images') } },
  // the game, and the Deck viewer at /deck.html
  build: {
    rollupOptions: {
      input: { main: page('index.html'), deck: page('deck.html') },
    },
  },
});
