import { defineConfig } from 'vite';

// base relativa: funciona en GitHub Pages (usuario.github.io/repositorio/) y en cualquier subcarpeta.
export default defineConfig({
  base: './',
  server: { port: 5173 },
  preview: { port: 4173 },
});
