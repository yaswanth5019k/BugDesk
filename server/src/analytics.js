import { isObjectIdOrHexString } from 'mongoose';
import { statuses, priorities } from './models/Issue.js';
import { categories } from './validators/issues.js';

const day = 86400000;
const dateKey = time => new Date(time).toISOString().slice(0, 10);
const counts = labels => Object.fromEntries(labels.map(label => [label, 0]));
const percentage = (value, total) => total ? Math.round(value * 1000 / total) / 10 : 0;

export function analytics({ Issue, Project }) {
  return async (req, res) => {
    const { project, days = '30', cohort = 'all' } = req.query;
    if (!['7', '30', '90'].includes(days) || !['all', 'period'].includes(cohort)) {
      return res.status(400).json({ error: 'Choose a supported date range.' });
    }
    if (project && !isObjectIdOrHexString(project)) return res.status(404).json({ error: 'Project not found.' });
    const projects = await Project.find({ owner: req.user.id }).select('name').sort({ name: 1 }).lean();
    const selected = projects.filter(p => !project || String(p._id) === project);
    if (project && !selected.length) return res.status(404).json({ error: 'Project not found.' });
    const match = { reporter: req.user._id, project: { $in: selected.map(p => p._id) } };
    const now = new Date();
    const start = new Date(Date.parse(dateKey(now)) - (Number(days) - 1) * day);
    const period = { $gte: start, $lte: now };
    const snapshot = cohort === 'period' ? [{ $match: { createdAt: period } }] : [];
    const groupDay = field => ({ $group: { _id: { $dateToString: { date: field, format: '%Y-%m-%d' } }, value: { $sum: 1 } } });
    const [result] = await Issue.aggregate([{ $match: match }, { $facet: {
      groups: [...snapshot, { $group: {
        _id: { project: '$project', status: '$status', priority: '$priority', category: '$category' },
        value: { $sum: 1 }
      } }],
      times: [...snapshot, { $match: { status: 'Resolved', resolvedAt: { $type: 'date' } } },
        { $group: { _id: null, mean: { $avg: { $max: [0, { $subtract: ['$resolvedAt', '$createdAt'] }] } } } }],
      created: [{ $match: { createdAt: period } }, groupDay('$createdAt')],
      resolved: [{ $unwind: '$activity' }, { $match: { 'activity.at': period, 'activity.current': 'Resolved',
        $or: [{ 'activity.event': 'Created' }, { 'activity.field': 'status' }] } }, groupDay('$activity.at')],
      recent: [...snapshot, { $sort: { createdAt: -1 } }, { $limit: 5 }, { $project: { title: 1, issueId: 1, priority: 1, status: 1 } }]
    } }]);
    const status = counts(statuses), priority = counts(priorities), category = counts(categories);
    const rows = new Map(selected.map(p => [String(p._id), { id: p._id, name: p.name, total: 0, ...counts(statuses) }]));
    let total = 0;
    for (const { _id: key, value } of result.groups) {
      const row = rows.get(String(key.project));
      row[key.status] += value;
      row.total += value;
      status[key.status] += value;
      priority[key.priority] += value;
      category[key.category] += value;
      total += value;
    }
    const daily = Array.from({ length: Number(days) }, (_, i) => ({ date: dateKey(+start + i * day), created: 0, resolved: 0 }));
    const byDate = new Map(daily.map(row => [row.date, row]));
    for (const series of ['created', 'resolved']) {
      for (const { _id, value } of result[series]) byDate.get(_id)[series] = value;
    }
    res.set('Cache-Control', 'no-store').json({ total, status, priority, category, daily,
      resolutionRate: percentage(status.Resolved, total), averageHours: result.times.length ? result.times[0].mean / 3600000 : null,
      projects: Array.from(rows.values(), row => ({ ...row, remaining: row.total - row.Resolved, percent: percentage(row.Resolved, row.total) })),
      choices: projects, recent: result.recent });
  };
}
