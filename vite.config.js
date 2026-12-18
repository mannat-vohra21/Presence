import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Runs the Express API (server/app.js) inside the Vite server, so
   `npm run dev` / `npm run preview` start the site AND the backend
   on the same address. On Vercel, api/index.js does the same job. */
function apiServer() {
  const appUrl = pathToFileURL(path.resolve('server/app.js')).href; // loaded from disk, not bundled into this config
  const mount = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url.startsWith('/api')) return next();
      const { app } = await import(appUrl);
      app(req, res, next);
    });
  };
  return { name: 'presence-api', configureServer: mount, configurePreviewServer: mount };
}

export default defineConfig({
  plugins: [react(), apiServer()],
  /* Vitest = test runner with the same commands as Jest (describe / it / expect) */
  test: {
    environment: 'jsdom',
    globals: false, testTimeout: 60000, hookTimeout: 60000, fileParallelism: false,
  },
});
