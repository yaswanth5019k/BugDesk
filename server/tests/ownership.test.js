import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { initializeModels } from '../src/models/index.js';
import { createApp } from '../src/app.js';

test('authentication, owner-scoped projects and dashboard on a disposable replica set', async t => {
  const replica = await MongoMemoryReplSet.create({ instanceOpts: [{ launchTimeout: 60000 }], replSet: { count: 1 } });
  t.after(() => replica.stop());
  const connection = await mongoose.createConnection(replica.getUri('bugdesk_test'), {
    autoIndex: false, autoCreate: false
  }).asPromise();
  const models = await initializeModels(connection);
  const app = createApp(connection.db, models, randomBytes(32).toString('hex'));
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await connection.close();
  });
  await once(server, 'listening');
  function request(path, method = 'GET', body, cookie = '') {
    return fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
      method, headers: { 'Content-Type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  }
  assert.deepEqual(await (await request('/health')).json(), { database: 'connected' });
  assert.equal((await request('/projects')).status, 401);
  async function register(name) {
    const res = await request('/auth/register', 'POST', { name, email: name + '@example.test', password: 'test-only-account' });
    assert.equal(res.status, 201);
    return res.headers.get('set-cookie').split(';')[0];
  }
  const owner = await register('owner');
  const other = await register('other');
  const login = await request('/auth/login', 'POST', { email: 'owner@example.test', password: 'test-only-account' });
  assert.equal(login.status, 200);
  const created = await request('/projects', 'POST', { name: 'Test project' }, owner);
  assert.equal(created.status, 201);
  const project = await created.json();
  const path = '/projects/' + project._id;
  assert.equal((await request(path, 'PATCH', { name: 'Changed' }, other)).status, 404);
  assert.equal((await request(path, 'DELETE', undefined, other)).status, 404);
  assert.equal((await (await request(path, 'GET', undefined, owner)).json()).name, project.name);
  assert.deepEqual(await (await request('/projects', 'GET', undefined, other)).json(), []);
  assert.equal((await (await request('/dashboard', 'GET', undefined, owner)).json()).total, 0);
  const body = { title: 'Form validation', description: 'Email field', project: project._id, category: 'Frontend' };
  const createIssue = () => request('/issues', 'POST', body, owner);
  const parallel = await Promise.all([createIssue(), createIssue()]);
  assert.deepEqual(parallel.map(r => r.status), [201, 201]);
  const issues = await Promise.all(parallel.map(r => r.json()));
  assert.equal(new Set(issues.map(i => i.issueId)).size, 2);
  assert.equal((await request(path, 'DELETE', undefined, owner)).status, 409);
  const issuePath = '/issues/' + issues[0].issueId;
  const changed = await request(issuePath, 'PATCH', { status: 'Resolved' }, owner);
  assert.equal(changed.status, 200);
  const resolved = await changed.json();
  assert.ok(resolved.resolvedAt);
  assert.equal(resolved.activity.at(-1).previous, 'Open');
  assert.equal((await request(issuePath, 'PATCH', { status: 'unknown' }, owner)).status, 400);
  const filtered = await request('/issues?q=validation&status=Resolved', 'GET', undefined, owner);
  assert.equal((await filtered.json()).length, 1);
  const stats = await (await request('/dashboard', 'GET', undefined, owner)).json();
  assert.equal(stats.total, 2);
  assert.equal(stats.counts.Resolved, 1);
  async function analytics(query = '', cookie = owner) {
    const response = await request('/analytics' + query, 'GET', undefined, cookie);
    assert.equal(response.status, 200);
    return response.json();
  }
  const snapshot = await analytics('?days=7&project=' + project._id);
  assert.equal(snapshot.daily.length, 7);
  assert.equal(snapshot.daily.reduce((n,d) => n+d.created, 0), 2);
  assert.equal(snapshot.daily.reduce((n,d) => n+d.resolved, 0), 1);
  assert.equal(snapshot.resolutionRate, 50);
  assert.equal(snapshot.projects[0].remaining, 1);
  assert.equal(snapshot.category.Frontend, 2);
  assert.equal(snapshot.priority.Medium, 2);
  assert.ok(snapshot.averageHours >= 0);
  assert.equal((await analytics('', other)).total, 0);
  assert.equal((await request('/analytics?project='+project._id, 'GET', undefined, other)).status, 404);
  await request(issuePath, 'PATCH', { priority: 'Critical', status: 'Testing' }, owner);
  const reopened = await analytics();
  assert.equal(reopened.resolutionRate, 0);
  assert.equal(reopened.averageHours, null);
  assert.equal(reopened.priority.Critical, 1);
  assert.equal(reopened.status.Testing, 1);
  assert.equal(reopened.daily.reduce((n,d) => n+d.resolved, 0), 1);
  const earlier = new Date(Date.now() - 12*86400000);
  await models.Issue.collection.updateOne({issueId: issues[0].issueId}, { $set: { createdAt: earlier } });
  assert.equal((await analytics('?days=7&cohort=period')).total, 1);
  assert.equal((await analytics('?days=30&cohort=period')).total, 2);
  for (const issue of issues) assert.equal((await request('/issues/' + issue.issueId, 'DELETE', undefined, owner)).status, 204);
  const empty = await analytics();
  assert.equal(empty.total, 0);
  assert.equal(empty.resolutionRate, 0);
  assert.equal(empty.projects[0].percent, 0);
  assert.equal(empty.daily.reduce((n,d) => n+d.created+d.resolved, 0), 0);
  const [racedCreate, racedDelete] = await Promise.all([createIssue(), request(path, 'DELETE', undefined, owner)]);
  if (racedCreate.status === 201) {
    assert.equal(racedDelete.status, 409);
    const survivor = await racedCreate.json();
    assert.equal((await (await request(path, 'GET', undefined, owner)).json()).issueCount, 1);
    await request('/issues/' + survivor.issueId, 'DELETE', undefined, owner);
    assert.equal((await request(path, 'DELETE', undefined, owner)).status, 204);
  } else {
    assert.equal(racedCreate.status, 404);
    assert.equal(racedDelete.status, 204);
    assert.equal(await models.Issue.countDocuments({ project: project._id }), 0);
  }
  assert.equal((await request('/auth/logout', 'POST', undefined, owner)).status, 204);
});
