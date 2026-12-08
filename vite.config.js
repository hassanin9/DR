import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['public/logo.png'],
      manifest: {
        name: 'DocPoint — إدارة العيادات',
        short_name: 'DocPoint',
        description: 'المنظومة الطبية الذكية لإدارة العيادات',
        theme_color: '#b83253',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'any',
        dir: 'rtl',
        lang: 'ar',
        icons: [
          {
            src: '/logo.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/logo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
  server: {
    host: true, // يسمح للأجهزة الأخرى على الشبكة بالوصول
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false
      }
    }
  }
});
