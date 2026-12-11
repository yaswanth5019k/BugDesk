import { createApp } from './app.js';
import { openDatabase, reportStartupFailure } from './database.js';
import { initializeModels } from './models/index.js';

try {
  const { db, client } = await openDatabase();
  let app;
  try {
    const models = await initializeModels(client);
    app = createApp(db, models, process.env.JWT_SECRET);
  } catch {
    await client.close();
    throw new Error('Model initialization failed.');
  }
  const port = Number(process.env.PORT || 4000);
  const server = app.listen(port, '127.0.0.1', () => {
    console.log('BugDesk API listening on port', port);
  });
  server.on('error', async () => {
    await client.close();
    reportStartupFailure();
  });
  const shutdown = () => server.close(() => client.close());
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  reportStartupFailure();
}
