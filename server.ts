import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import apiRouter from './src/routes/api.ts';

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';
const frontendRoot = path.resolve(import.meta.dirname, 'artifacts/resp-planning-hub');

async function startServer() {
  const app = express();

  app.use('/api', express.json({ limit: '512kb' }));
  app.use('/api', express.urlencoded({ extended: true }));
  app.use('/api', apiRouter);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(frontendRoot, 'vite.config.ts'),
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(frontendRoot, 'dist/public');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[RESP Planning Hub] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
