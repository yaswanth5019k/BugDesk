import { isObjectIdOrHexString } from 'mongoose';
import { statuses, priorities } from '../models/Issue.js';

export const categories = ['Frontend', 'Backend', 'Database', 'UI/UX', 'Performance', 'Other'];
const enums = { status: statuses, priority: priorities, category: categories };
const limits = { title: 200, description: 8000, stepsToReproduce: 8000, expectedBehavior: 4000, actualBehavior: 4000 };

function invalid(field) {
  throw Object.assign(new Error('Invalid ' + field + '.'), { status: 400 });
}

export function issueFields(body, create) {
  if (!body || Array.isArray(body) || typeof body !== 'object') invalid('issue');
  const fields = {};
  for (const [name, value] of Object.entries(body)) {
    if (Object.hasOwn(enums, name) && enums[name].includes(value)) fields[name] = value;
    else if (Object.hasOwn(limits, name) && typeof value === 'string' && value.length <= limits[name]) fields[name] = value.trim();
    else if (create && name === 'project' && isObjectIdOrHexString(value)) fields.project = value;
    else invalid(name);
  }
  for (const name of ['title', 'description', 'category', 'project']) {
    if ((create || Object.hasOwn(fields, name)) && !fields[name]) invalid(name);
  }
  if (!Object.keys(fields).length) invalid('empty update');
  return fields;
}

export function issueFilters(query) {
  const filter = {};
  for (const [key, values] of Object.entries(enums)) {
    if (!query[key]) continue;
    if (!values.includes(query[key])) invalid(key);
    filter[key] = query[key];
  }
  if (query.project) {
    if (!isObjectIdOrHexString(query.project)) invalid('project');
    filter.project = query.project;
  }
  if (query.q) {
    if (typeof query.q !== 'string' || query.q.length > 200) invalid('search');
    const escaped = Array.from(query.q.trim(), ch => '\\^$.*+?()[]{}|'.includes(ch) ? '\\' + ch : ch).join('');
    const pattern = new RegExp(escaped, 'i');
    filter.$or = [{ title: pattern }, { issueId: pattern }];
  }
  return filter;
}
