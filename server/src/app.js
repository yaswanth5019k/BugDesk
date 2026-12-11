import express from 'express';
import { workspaceRoutes } from './routes.js';

export function createApp(db, models, secret) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));
  app.get('/api/health', async (_request, response) => {
    try {
      await db.command({ ping: 1 });
      response.json({ database: 'connected' });
    } catch {
      response.status(503).json({ database: 'unavailable' });
    }
  });
  if (models) app.use('/api', workspaceRoutes(models, secret));
  return app;
}
