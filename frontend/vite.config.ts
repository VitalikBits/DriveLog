import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://drivelog-backend.onrender.com',
        changeOrigin: true,
        secure: false,
        configure: (proxy, _options) => {
          proxy.on('proxyReq', (proxyReq, _req, _res) => {
            // Підміняємо Origin на дозволений бекендом
            proxyReq.setHeader('Origin', 'https://drivelog-frontend.onrender.com');
          });
        },
      },
    },
  },
})