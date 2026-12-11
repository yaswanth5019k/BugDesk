import { openDatabase, reportStartupFailure } from './database.js';

try {
  const { client } = await openDatabase();
  await client.close();
  console.log('Database ping succeeded.');
} catch {
  reportStartupFailure();
}
