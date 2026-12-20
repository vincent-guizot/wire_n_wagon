import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5050,
    proxy: {
      '/api': {
        target: 'http://localhost:3550',
        changeOrigin: true,
      },
    },
  },
});
