import { run } from './workspace.js';
try { await run(); }
catch (error) {
  console.error(error.constructor.name === 'SeedError' ? error.message : 'Seed failed. Check database connectivity, permissions and unique indexes.');
  process.exitCode = 1;
}
