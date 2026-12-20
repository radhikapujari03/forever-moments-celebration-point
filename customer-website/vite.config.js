import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SPA_ROUTE_DIRECTORIES = [
  'about',
  'packages',
  'gallery',
  'facilities',
  'availability',
  'book',
  'booking/confirmed',
  'booking/status',
  'contact',
  'admin',
  'admin/login',
  'admin/dashboard',
  'admin/bookings',
  'admin/calendar',
  'admin/customers',
  'admin/packages',
  'admin/gallery',
  'admin/enquiries',
  'admin/payments',
  'admin/reviews',
  'admin/analytics',
  'admin/settings',
];

function spaStaticRouteFallbacks() {
  return {
    name: 'spa-static-route-fallbacks',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexHtmlPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) return;

      const html = fs.readFileSync(indexHtmlPath, 'utf8');
      fs.writeFileSync(path.join(distDir, '404.html'), html);

      for (const route of SPA_ROUTE_DIRECTORIES) {
        const targetDir = path.join(distDir, route);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, 'index.html'), html);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), spaStaticRouteFallbacks()],
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/d3-')) {
            return 'vendor-d3';
          }
          if (id.includes('node_modules/victory-vendor')) {
            return 'vendor-victory';
          }
          if (id.includes('node_modules/recharts')) {
            return 'vendor-charts';
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'vendor-motion';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router')
          ) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
