import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Types } from 'mongoose';
import { openDatabase } from '../src/database.js';
import { initializeModels } from '../src/models/index.js';
import { statuses } from '../src/models/Issue.js';
import { issueFields } from '../src/validators/issues.js';

const names = ['nexus-commerce', 'authguard', 'pulse-analytics', 'cloudsync', 'payflow', 'devportal'];
const catalog = names.map(name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url), 'utf8')));
const hour = 3600000;
const fail = message => { throw new SeedError(message); };
class SeedError extends Error {}

function projectId(owner, project) {
  const digest = createHash('sha256').update('bugdesk-workspace-v1:' + owner + ':' + project).digest('hex');
  return new Types.ObjectId(digest.slice(0, 24));
}

export function prepare(owner, now = Date.now()) {
  const projects = [];
  const issues = [];
  const titles = new Set();
  for (const [index, spec] of catalog.entries()) {
    const _id = projectId(owner, spec.name);
    const workflow = statuses.flatMap((status, i) => Array(spec.statuses[i]).fill(status));
    if (workflow.length !== spec.issues.length) fail('Status totals do not match the catalog.');
    const projectIssues = spec.issues.map((item, i) => {
      if (titles.has(item.title)) fail('Duplicate title in catalog.');
      titles.add(item.title);
      // Seventeen is coprime to each project size, so each status slot is visited once.
      const status = workflow[(i * 17 + index) % workflow.length];
      const { actualBehavior, expectedBehavior, stepsToReproduce, ...rest } = item;
      const description = item.description;
      const fields = issueFields({ ...rest, description, stepsToReproduce, expectedBehavior, actualBehavior, status, project: String(_id) }, true);
      const ageHours = 2 + ((i * 163 + index * 311) % (87 * 24));
      const createdAt = new Date(now - ageHours * hour);
      const activity = [{ actor: owner, at: createdAt, event: 'Created', current: 'Open' }];
      const transitions = statuses.slice(1, statuses.indexOf(status) + 1);
      const duration = Math.min(ageHours * .85, 5 + (i * 11 + index * 19) % 300);
      for (const [step, current] of transitions.entries()) {
        const at = new Date(+createdAt + hour * duration * (step + 1) / transitions.length);
        activity.push({ actor: owner, event: 'Updated', field: 'status', previous: statuses[step], current, at });
      }
      const updatedAt = activity.at(-1).at;
      return { ...fields, project: _id, reporter: owner, activity, createdAt, updatedAt, resolvedAt: status === 'Resolved' ? updatedAt : null };
    });
    const createdAt = new Date(Math.min(...projectIssues.map(i => +i.createdAt)) - 8 * hour);
    const updatedAt = new Date(Math.max(...projectIssues.map(i => +i.updatedAt)));
    projects.push({ _id, owner, name: spec.name, description: spec.description, issueCount: projectIssues.length, createdAt, updatedAt });
    issues.push(...projectIssues);
  }
  return { projects, issues: issues.sort((a, b) => a.createdAt - b.createdAt) };
}

export async function populate(models, owner, now) {
  const { Project, Issue, Counter, User } = models;
  const { projects, issues } = prepare(owner, now);
  const projectIds = projects.map(p => p._id);
  return Project.db.transaction(async session => {
    if (!await User.exists({ _id: owner }).session(session)) fail('Owner account does not exist.');
    const existing = await Project.countDocuments({ _id: { $in: projectIds }, owner }).session(session);
    if (existing === projects.length) return 'Already populated; no writes.';
    if (existing || await Project.exists({ owner, name: { $in: projects.map(p => p.name) } }).session(session)) {
      fail('Project name or partial dataset already exists. No records changed.');
    }
    const counter = await Counter.findOneAndUpdate({ _id: 'issues' }, { $inc: { value: issues.length } }, { new: true, upsert: true, session });
    const first = counter.value - issues.length + 1;
    await Project.insertMany(projects, { ordered: true, session, timestamps: false });
    const numbered = issues.map((issue, i) => ({ ...issue, issueId: 'BUG-' + String(first + i).padStart(3, '0') }));
    await Issue.insertMany(numbered, { ordered: true, session, timestamps: false });
    return 'Inserted ' + projects.length + ' projects and ' + issues.length + ' issues.';
  });
}

export async function run() {
  const { client, db } = await openDatabase();
  try {
    if (db.databaseName !== 'bugdesk_db') fail('Expected bugdesk_db.');
    const args = process.argv.slice(2);
    if (args.length && (args.length !== 2 || args[0] !== '--owner' || !/^[a-f0-9]{24}$/i.test(args[1]))) fail('Use --owner followed by a BugDesk user ObjectId.');
    const owners = await db.collection('users').find(args.length ? { _id: new Types.ObjectId(args[1]) } : {}, { projection: { _id: 1 } }).limit(2).toArray();
    if (owners.length !== 1) fail('Specify one existing BugDesk user with --owner.');
    const models = await initializeModels(client);
    console.log(await populate(models, owners[0]._id));
    const ids = catalog.map(p => projectId(owners[0]._id, p.name));
    const scope = { project: { $in: ids }, reporter: owners[0]._id };
    for (const field of ['status', 'priority']) {
      const rows = await models.Issue.aggregate([{ $match: scope }, { $group: { _id: '$' + field, n: { $sum: 1 } } }]);
      console.log(field, Object.fromEntries(rows.map(r => [r._id, r.n])));
    }
  } finally { await client.close(); }
}
