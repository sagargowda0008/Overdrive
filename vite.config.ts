import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function rootEntryHtmlPlugin(): Plugin {
  return {
    name: 'root-entry-html',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const reqPath = req.url?.split('?')[0];
        if (reqPath === '/' || reqPath === '/index.html') {
          const templatePath = path.resolve(server.config.root, 'client.html');
          const rawHtml = fs.readFileSync(templatePath, 'utf-8');
          const html = await server.transformIndexHtml(req.url ?? '/', rawHtml);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
          return;
        }
        next();
      });
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const builtClient = path.join(distDir, 'client.html');
      const builtIndex = path.join(distDir, 'index.html');
      if (fs.existsSync(builtClient)) {
        fs.renameSync(builtClient, builtIndex);
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), rootEntryHtmlPlugin()],
  build: {
    rollupOptions: {
      input: path.resolve(__dirname, 'client.html'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
