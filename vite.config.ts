import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  server: {
    allowedHosts: [
      'prism-swivel-unscented.ngrok-free.dev',
    ],

    proxy: {
      '/api': {
        target: 'http://192.168.200.198:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
