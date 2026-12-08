import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    port: mode === 'demo' ? 5174 : 5173,
    strictPort: mode === 'demo',
    proxy: {
      '/api': {
        target: mode === 'demo' ? 'http://localhost:5001' : 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
}));
