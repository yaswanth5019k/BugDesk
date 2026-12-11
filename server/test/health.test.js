import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../src/app.js';

for (const available of [true, false]) {
  test('health responds when database availability is ' + available, async t => {
    const db = { async command(command) {
      assert.deepEqual(command, { ping: 1 });
      if (!available) throw new Error('Offline');
    } };
    const server = createApp(db).listen(0, '127.0.0.1');
    t.after(() => new Promise(resolve => server.close(resolve)));
    await once(server, 'listening');
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/health');
    assert.equal(response.status, available ? 200 : 503);
    assert.deepEqual(await response.json(), { database: available ? 'connected' : 'unavailable' });
  });
}
