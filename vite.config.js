import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ['chart.js', 'react-chartjs-2'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/analytics'],
        },
      },
    },
  },
  optimizeDeps: {
    // Ushbu paketlarni Vite bundl qilmaslik uchun chiqarib tashlaymiz
    exclude: [
      'babel-plugin-macros',
      '@fortawesome-internal-tools/fontawesome-icons/canonical',
      '@fortawesome-internal-tools/fontawesome-icons/legacy'
    ]
  }
})
