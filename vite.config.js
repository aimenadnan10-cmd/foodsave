import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages project sites are served from /<repository>/.
  // Keep local development and previews rooted at /.
  base: process.env.GITHUB_ACTIONS ? '/foodsave/' : '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const path = id.replaceAll('\\', '/');
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(path)) return 'react-vendor';
          if (/\/node_modules\/(recharts|victory-vendor|d3-[^/]+)\//.test(path)) return 'chart-vendor';
          if (/\/node_modules\/lucide-react\//.test(path)) return 'icons-vendor';
        },
      },
    },
  },
});
