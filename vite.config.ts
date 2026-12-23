import { defineConfig } from 'vite';
export default defineConfig({ root: 'client', base: './', define: { BUILD: JSON.stringify(Date.now().toString(36)) }, server: { proxy: { '/api': 'http://127.0.0.1:8787', '/ws': { target: 'ws://127.0.0.1:8787', ws: true } } }, build: { outDir: '../dist', emptyOutDir: true } });
