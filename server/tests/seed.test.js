import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { initializeModels } from '../src/models/index.js';
import { createApp } from '../src/app.js';
import { populate } from '../seed/workspace.js';

test('workspace seed is additive, repeatable and visible through authenticated APIs', async () => {
  const replica = await MongoMemoryReplSet.create({ instanceOpts: [{ launchTimeout: 60000 }], replSet: { count: 1 } });
  let connection, server;
  try {
    connection = await mongoose.createConnection(replica.getUri('seed_test'), { autoCreate: false, autoIndex: false }).asPromise();
    const models = await initializeModels(connection);
    server = createApp(connection.db, models, randomBytes(32).toString('hex')).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port + '/api';
    const register = await fetch(base+'/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Seed QA', email: 'seed@example.test', password: randomBytes(24).toString('hex') }) });
    assert.equal(register.status, 201);
    const headers = { cookie: register.headers.get('set-cookie').split(';')[0] };
    const { id } = await register.json();
    const original = await models.Project.create({ owner: id, name: 'Existing workspace' });
    const owner = new mongoose.Types.ObjectId(id);
    assert.match(await populate(models, owner), /Inserted 6 projects and 128 issues/);
    assert.match(await populate(models, owner), /Already populated/);
    assert.equal((await models.Project.findById(original.id)).issueCount, 0);
    assert.equal((await models.Counter.findById('issues')).value, 128);
    async function get(path) {
      const response = await fetch(base + path, { headers });
      assert.equal(response.status, 200);
      return response.json();
    }
    const stats = await get('/analytics?days=90');
    assert.deepEqual(stats.status, { Open: 24, 'In Progress': 16, Testing: 9, Resolved: 79 });
    assert.deepEqual(stats.priority, { Critical: 12, High: 34, Medium: 52, Low: 30 });
    assert.equal(stats.daily.reduce((n, d) => n+d.created, 0), 128);
    assert.equal(stats.daily.reduce((n, d) => n+d.resolved, 0), 79);
    const list = await get('/issues');
    assert.equal(new Set(list.map(i=>i.issueId)).size,128);
    const detail = await get('/issues/'+list.find(i=>i.status==='Resolved').issueId);
    assert.equal(detail.activity.at(-1).at,detail.resolvedAt);
    assert.equal(detail.activity[0].at,detail.createdAt);
    const projects = await get('/projects');
    for (const p of projects) assert.equal(p.issueCount,list.filter(i=>i.project._id===p._id).length);
    for (const i of await models.Issue.find().lean()) {
      assert.equal(String(i.reporter), id);
      assert.equal(i.activity.at(-1).current,i.status);
      assert.equal(+i.updatedAt,+i.activity.at(-1).at);
      assert.ok(i.updatedAt <= new Date());
      assert.ok(i.description && i.stepsToReproduce && i.actualBehavior && i.expectedBehavior);
      assert.equal(Boolean(i.resolvedAt),i.status==='Resolved');
    }
  } finally {
    if (server) await new Promise(done=>server.close(done));
    await connection?.close();
    await replica.stop();
  }
});
