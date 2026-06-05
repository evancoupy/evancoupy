import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuration Vite — bundler ultra-rapide pour le développement et la production.
// Le plugin React active le Fast Refresh (rechargement à chaud des composants).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
})
