import { analytics } from './analytics.js';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { isObjectIdOrHexString } from 'mongoose';
import { issueRoutes } from './issues.js';

function reject(status, message) {
  throw Object.assign(new Error(message), { status });
}

function projectFields(body) {
  const name = typeof body?.name === 'string' && body.name.trim();
  const description = body?.description ?? '';
  if (!name || name.length > 100 || typeof description !== 'string' || description.length > 2000) {
    reject(400, 'Enter a project name up to 100 characters and a description up to 2000 characters.');
  }
  return { name, description: description.trim() };
}

export function workspaceRoutes(models, secret) {
  const { User, Project, Issue } = models;
  if (!secret || secret.length < 32) throw new Error('Set JWT_SECRET in the server environment.');
  const router = Router();
  router.use(cookieParser());
  const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/' };
  const limit = rateLimit({ windowMs: 15 * 60000, limit: 40, message: { error: 'Try again in 15 minutes.' } });
  const profile = user => ({ id: user.id, name: user.name, email: user.email });
  function signIn(res, user, status) {
    const token = jwt.sign({}, secret, { subject: user.id, expiresIn: '8h', algorithm: 'HS256' });
    res.cookie('session', token, { ...cookie, maxAge: 8 * 3600000 }).status(status).json(profile(user));
  }
  router.post('/auth/register', limit, async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
        typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
      reject(400, 'Enter a name, valid email and password of at least 8 characters (maximum 72 bytes).');
    }
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
    signIn(res, user, 201);
  });
  router.post('/auth/login', limit, async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') reject(400, 'Email and password required.');
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!user || !await bcrypt.compare(password, user.passwordHash)) reject(401, 'Invalid email or password.');
    signIn(res, user, 200);
  });
  router.post('/auth/logout', (_req, res) => res.clearCookie('session', cookie).sendStatus(204));
  router.use(async (req, _res, next) => {
    let id;
    try { id = jwt.verify(req.cookies.session, secret, { algorithms: ['HS256'] }).sub; }
    catch { reject(401, 'Sign in to continue.'); }
    req.user = await User.findById(id);
    if (!req.user) reject(401, 'Sign in to continue.');
    next();
  });
  router.get('/auth/me', (req, res) => res.json(profile(req.user)));
  router.get('/analytics', analytics(models));
  router.use('/issues', issueRoutes(models));
  router.get('/projects', async (req, res) => res.json(await Project.find({ owner: req.user.id }).sort({ createdAt: -1 })));
  router.post('/projects', async (req, res) => {
    res.status(201).json(await Project.create({ ...projectFields(req.body), owner: req.user.id }));
  });
  router.param('projectId', (req, _res, next, id) => {
    if (!isObjectIdOrHexString(id)) reject(404, 'Project not found.');
    req.projectFilter = { _id: id, owner: req.user.id };
    next();
  });
  router.get('/projects/:projectId', async (req, res) => {
    res.json(await Project.findOne(req.projectFilter) || reject(404, 'Project not found.'));
  });
  router.patch('/projects/:projectId', async (req, res) => {
    const project = await Project.findOne(req.projectFilter);
    if (!project) reject(404, 'Project not found.');
    project.set(projectFields({ name: project.name, description: project.description, ...req.body }));
    res.json(await project.save());
  });
  router.delete('/projects/:projectId', async (req, res) => {
    const deleted = await Project.deleteOne({ ...req.projectFilter, issueCount: 0 });
    if (deleted.deletedCount) return res.sendStatus(204);
    if (!await Project.exists(req.projectFilter)) reject(404, 'Project not found.');
    reject(409, 'Remove the project’s issues before deleting it.');
  });
  router.get('/dashboard', async (req, res) => {
    const rows = await Issue.aggregate([
      { $match: { reporter: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const counts = Object.fromEntries(rows.map(row => [row._id, row.count]));
    const recent = await Issue.find({ reporter: req.user.id }).sort({ createdAt: -1 }).limit(5)
      .select('issueId title priority status').lean();
    res.json({ counts, total: rows.reduce((sum, row) => sum + row.count, 0), recent });
  });
  router.use((err, _req, res, _next) => {
    if (err.code === 11000) return res.status(409).json({ error: 'This entry already exists.' });
    const status = err.status || 500;
    res.status(status).json({ error: status < 500 ? err.message : 'Request failed.' });
  });
  return router;
}
