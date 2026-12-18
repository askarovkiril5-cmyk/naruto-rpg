import { readFile } from 'node:fs/promises';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      // A serialized SVG loaded via Image cannot fetch external textures.
      // Vite 5 treats ?inline on large JPEGs as a normal asset URL.
      name: 'embed-iris-textures',
      enforce: 'pre',
      async load(id) {
        if (!id.includes('/src/assets/irises/') || !id.endsWith('.jpg?inline')) return null;
        const file = id.split('?')[0];
        this.addWatchFile(file);
        const bytes = await readFile(file);
        return 'export default "data:image/jpeg;base64,' + bytes.toString('base64') + '"';
      }
    }
  ],
  base: './',
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:4000', ws: true, changeOrigin: true },
      '/audio': { target: 'http://localhost:4000', changeOrigin: true },
      '/frames': { target: 'http://localhost:4000', changeOrigin: true },
      '/clans': { target: 'http://localhost:4000', changeOrigin: true }
    }
  }
});
