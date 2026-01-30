// import { defineConfig } from 'vite'
// import react from '@vitejs/plugin-react'

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     proxy: {
//       // 1. Specific WebSocket rule FIRST
//       '/api/ws': {
//         target: 'http://127.0.0.1:5000',
//         ws: true,
//         changeOrigin: true,
//       },
//       // 2. General API rule SECOND
//       '/api': {
//         target: 'http://127.0.0.1:5000',
//         changeOrigin: true,
//         secure: false,
//       },
//     }
//   }
// })

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/ws': {
        target: 'http://127.0.0.1:5000',
        ws: true,
        changeOrigin: true
      },
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
        // Disable proxy buffering for SSE
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes, req) => {
            if (req.url?.includes('/api/stream')) {
              proxyRes.headers['cache-control'] = 'no-cache';
              proxyRes.headers['connection'] = 'keep-alive';
            }
          });
        }
      }
    }
  }
})