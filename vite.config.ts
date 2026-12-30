import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  publicDir: 'public',
  build: { outDir: 'dist/web', emptyOutDir: true, assetsDir: 'assets', target: 'es2022' },
  server: { host: '127.0.0.1', port: 5173, proxy: { '/ws': { target: 'ws://127.0.0.1:3000', ws: true } } },
});
