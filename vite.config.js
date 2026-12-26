import { defineConfig } from 'vite';

// Using a relative base path ensures Electron can load dist/index.html over file://
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true
  },
  server: {
    port: 5173,
    strictPort: false
  }
});
