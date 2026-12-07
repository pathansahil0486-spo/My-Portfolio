import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiProxyConfig = {
  '/api': {
    target: 'http://localhost:5000',
    changeOrigin: true
  },
  '/images': {
    target: 'http://localhost:5000',
    changeOrigin: true
  },
  '/uploads': {
    target: 'http://localhost:5000',
    changeOrigin: true
  },
  '/assets': {
    target: 'http://localhost:5000',
    changeOrigin: true
  }
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: apiProxyConfig
  },
  preview: {
    port: 4173,
    proxy: apiProxyConfig
  }
});
