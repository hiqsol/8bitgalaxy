import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const page = (name: string) => resolve(import.meta.dirname, name);

export default defineConfig({
  plugins: [vue()],
  publicDir: '../../public',
  server: { port: 5173 },
  // the legacy styles of the pixel perfect look refer to $images
  resolve: { alias: { $images: resolve(import.meta.dirname, '../../public/images') } },
  // the game, and the Deck viewer at /deck.html: once, in the build of the default look
  build: {
    rollupOptions: {
      input: process.env.VITE_LOOK === 'pp' ? { main: page('index.html') } : { main: page('index.html'), deck: page('deck.html') },
    },
  },
});
