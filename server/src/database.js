import mongoose from 'mongoose';

export async function openDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing from the server environment.');
  const connection = mongoose.createConnection();
  try {
    await connection.openUri(uri, {
      dbName: process.env.MONGODB_DATABASE || 'bugdesk_db',
      serverSelectionTimeoutMS: 8000,
      autoIndex: false,
      autoCreate: false,
      appName: 'BugDesk'
    });
    const db = connection.db;
    await db.command({ ping: 1 });
    return { client: connection, db };
  } catch {
    await connection.close();
    throw new Error('Database connection failed. Check the URI, Atlas network access and database user.');
  }
}

// Driver errors may include connection information. Keep diagnostics bounded.
export function reportStartupFailure() {
  console.error(process.env.MONGODB_URI
    ? 'Startup failed. Check the database connection and local port.'
    : 'Set MONGODB_URI in server/.env to connect.');
  process.exitCode = 1;
}
