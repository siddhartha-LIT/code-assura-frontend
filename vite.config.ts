import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  server: {
    allowedHosts: [
      'prism-swivel-unscented.ngrok-free.dev',
    ],

    proxy: {
      '/health': {
        target: 'http://192.168.200.238:8000',
        changeOrigin: true,
        secure: false,
      },
      '/api': {
        target: 'http://192.168.200.30:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
