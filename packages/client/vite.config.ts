import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  publicDir: '../../public',
  server: { port: 5173 },
  // the board's legacy styles, src/pp/styles, refer to $images
  resolve: { alias: { $images: resolve(import.meta.dirname, '../../public/images') } },
});
