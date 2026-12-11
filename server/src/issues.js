import { Router } from 'express';
import { issueFields, issueFilters } from './validators/issues.js';

function missing(record) {
  throw Object.assign(new Error(record + ' not found.'), { status: 404 });
}

export function issueRoutes({ Project, Issue, Counter }) {
  const router = Router();
  const owned = req => ({ issueId: req.params.id, reporter: req.user._id });
  router.get('/', async (req, res) => {
    const filter = { ...issueFilters(req.query), reporter: req.user._id };
    const issues = await Issue.find(filter).select('-activity').populate('project', 'name')
      .sort({ createdAt: req.query.sort === 'oldest' ? 1 : -1 });
    res.json(issues);
  });
  router.get('/:id', async (req, res) => {
    res.json(await Issue.findOne(owned(req)).populate('project', 'name') || missing('Issue'));
  });
  router.post('/', async (req, res) => {
    const fields = issueFields(req.body, true);
    const actor = req.user._id;
    const issue = await Issue.db.transaction(async session => {
      const project = await Project.updateOne({ _id: fields.project, owner: actor }, { $inc: { issueCount: 1 } }, { session });
      if (!project.matchedCount) missing('Project');
      const counter = await Counter.findOneAndUpdate({ _id: 'issues' }, { $inc: { value: 1 } }, { upsert: true, new: true, session });
      const issueId = 'BUG-' + String(counter.value).padStart(3, '0');
      const [created] = await Issue.create([{ ...fields, issueId, reporter: actor,
        resolvedAt: fields.status === 'Resolved' ? new Date() : null,
        activity: [{ actor, event: 'Created', current: fields.status || 'Open' }] }], { session });
      return created;
    });
    res.status(201).json(issue);
  });
  router.patch('/:id', async (req, res) => {
    const fields = issueFields(req.body, false);
    const result = await Issue.db.transaction(async session => {
      const issue = await Issue.findOne(owned(req)).session(session);
      if (!issue) missing('Issue');
      for (const [field, value] of Object.entries(fields)) {
        if (issue[field] === value) continue;
        issue.activity.push({ actor: req.user.id, event: 'Updated', field, previous: issue[field], current: value });
        issue[field] = value;
        if (field === 'status') issue.resolvedAt = value === 'Resolved' ? new Date() : null;
      }
      return issue.save({ session });
    });
    res.json(result);
  });
  router.delete('/:id', async (req, res) => {
    await Issue.db.transaction(async session => {
      const issue = await Issue.findOneAndDelete(owned(req), { session });
      if (!issue) missing('Issue');
      const project = await Project.updateOne({ _id: issue.project, owner: req.user.id, issueCount: { $gt: 0 } },
        { $inc: { issueCount: -1 } }, { session });
      if (!project.matchedCount) throw new Error('Inconsistent project count.');
    });
    res.sendStatus(204);
  });
  return router;
}
