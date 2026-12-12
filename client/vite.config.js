import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendTarget = env.VITE_BACKEND_URL || 'https://interview-hub-1-1dah.onrender.com';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      open: false,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      outDir: 'dist',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (
                id.includes('react-router') ||
                id.includes('/react/') ||
                id.includes('\\react\\') ||
                id.includes('react-dom') ||
                id.includes('scheduler')
              ) {
                return 'vendor-react';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (
                id.includes('react-markdown') ||
                id.includes('remark') ||
                id.includes('rehype') ||
                id.includes('highlight.js') ||
                id.includes('unified')
              ) {
                return 'vendor-markdown';
              }
              return undefined;
            }
            if (id.includes('/src/content/') || id.includes('\\src\\content\\')) {
              return 'curriculum-markdown';
            }
            if (id.includes('/shared/data/') || id.includes('\\shared\\data\\') || id.includes('/src/data/') || id.includes('\\src\\data\\')) {
              return 'curriculum-banks';
            }
            return undefined;
          },
        },
      },
    },
  };
});
