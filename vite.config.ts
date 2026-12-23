import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    {
      // The 3D stage cannot be swapped while it runs: load the page anew.
      name: 'reload-on-stage-change',
      handleHotUpdate({ file, server }) {
        if (!/\/src\/(engine|motion)\//.test(file)) return;
        server.ws.send({ type: 'full-reload' });
        return [];
      },
    },
  ],
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/three/')) return 'three';
          if (id.includes('/gsap/')) return 'motion';
          if (id.includes('/@theatre/') || id.includes('/immutable/'))
            return 'timeline';
          if (/\/(react|react-dom|scheduler)\//.test(id)) return 'react';
        },
      },
    },
  },
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
});
