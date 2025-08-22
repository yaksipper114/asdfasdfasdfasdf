import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Forward API requests to your server to avoid CORS in dev
      '/api': 'http://localhost:5000'
    }
  }
})
