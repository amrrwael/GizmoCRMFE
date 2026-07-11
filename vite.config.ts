// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://localhost:7179',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => {
          // Log the path being proxied
          console.log('🔀 Proxying:', path);
          return path;
        },
        configure: (proxy) => {
          proxy.on('error', (err) => {
            console.log('❌ Proxy error:', err);
          });
          proxy.on('proxyReq', (proxyReq, req) => {
            console.log('📤 Proxying request:', req.method, req.url);
          });
          proxy.on('proxyRes', (proxyRes, req) => {
            console.log('📥 Proxy response:', proxyRes.statusCode, req.url);
          });
        },
      },
    },
  },
})