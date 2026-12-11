import { Dot, Priority, Progress, statusColors } from './Charts.jsx';
import React, { useEffect, useState } from 'react';
import { api } from '../services/api.js';

function projectColor(id = '') {
  const hue = Array.from(id).reduce((hash,ch) => (hash*31+ch.charCodeAt(0))%360, 0);
  return 'hsl('+hue+' 55% 38%)';
}
const statuses = ['Open', 'In Progress', 'Testing', 'Resolved'];
const priorities = ['Critical', 'High', 'Medium', 'Low'];
const categories = ['Frontend', 'Backend', 'Database', 'UI/UX', 'Performance', 'Other'];
const technical = { stepsToReproduce: 'Steps to Reproduce', expectedBehavior: 'Expected Behavior', actualBehavior: 'Actual Behavior' };
const detailUrl = issue => '/issues/' + encodeURIComponent(issue.issueId);

function SelectField({ name, values, initial, blank }) {
  return <label>{name}<select name={name} defaultValue={initial || ''} required={!blank}>
    {blank && <option value="">All</option>}{values.map(value => <option key={value}>{value}</option>)}</select></label>;
}

function IssueForm({ issue, projects, report }) {
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const saved = await api(issue ? detailUrl(issue) : '/issues', { method: issue ? 'PATCH' : 'POST', body });
      location.assign(detailUrl(saved));
    } catch (err) { report(err.message); setBusy(false); }
  }
  return <section className="drawer"><h1>{issue ? 'Edit Issue' : 'Create Issue'}</h1>
    <form onSubmit={save}><label>Title<input name="title" required maxLength={200} defaultValue={issue?.title}/></label>
      <label>Description<textarea name="description" required defaultValue={issue?.description}/></label>
      {!issue && <label>Project<select required name="project">{projects.map(project => <option key={project._id} value={project._id}>{project.name}</option>)}</select></label>}
      <div className="properties"><SelectField name="priority" values={priorities} initial={issue?.priority || 'Medium'}/>
        <SelectField name="status" values={statuses} initial={issue?.status || 'Open'}/>
        <SelectField name="category" values={categories} initial={issue?.category || 'Other'}/></div>
      <details><summary>Technical details</summary>{Object.entries(technical).map(([name, label]) => <label key={name}>{label}<textarea name={name} defaultValue={issue?.[name]}/></label>)}</details>
      {!issue && !projects.length && <p><a href="/projects">Create a project</a> before reporting an issue.</p>}
      <div><button className="primary" disabled={busy || (!issue && !projects.length)}>Save issue</button> <a href={issue ? detailUrl(issue) : '/issues'}>Cancel</a></div>
    </form></section>;
}

function Details({ issue, report, user }) {
  async function remove() {
    if (!window.confirm('Delete issue ' + issue.issueId + '?')) return;
    try { await api(detailUrl(issue), { method: 'DELETE' }); location.assign('/issues'); }
    catch (err) { report(err.message); }
  }
  return <><small>{issue.issueId}</small><div className="heading"><h1>{issue.title}</h1><div><a href={detailUrl(issue) + '/edit'}>Edit</a> <button onClick={remove}>Delete</button></div></div>
    <div className="detail-layout"><div><section className="panel"><h2>Description</h2><p>{issue.description}</p>{Object.entries(technical).map(([key,label]) => issue[key] && <div key={key}><h2>{label}</h2><p>{issue[key]}</p></div>)}</section>
      <section className="panel"><h2>Activity History</h2>{issue.activity.map((event,index) => <p key={index}><strong>{user.name}</strong> · {event.event} {event.field || 'issue'} · {event.previous && event.previous + ' → '}{event.current} <small>{new Date(event.at).toLocaleString()}</small></p>)}</section></div>
      <section className="panel"><h2>Properties</h2>{[['Project',issue.project?.name],['Status',issue.status],['Priority',issue.priority],['Category',issue.category],['Reporter',user.name]].map(([key,value]) => <p key={key}><small>{key}</small><br/>{key === 'Priority' ? <Priority value={value}/> : value}</p>)}</section></div></>;
}

export function Issues({ user, onExpired }) {
  const path = location.pathname;
  const board = path === '/board';
  const create = path === '/issues/new';
  const id = !create && path.split('/')[2];
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const query = new URLSearchParams(location.search);
  useEffect(() => {
    let active = true;
    Promise.all([api('/projects'), api(id ? '/issues/' + encodeURIComponent(id) : '/issues?' + location.search.slice(1))])
      .then(([projects, issues]) => { if (active) setResult({ projects, issues }); })
      .catch(err => { if (active) { if (err.status === 401) onExpired(); else setError(err.message); } });
    return () => { active = false; };
  }, [id, revision]);
  async function move(issue, status) {
    try { await api(detailUrl(issue), { method: 'PATCH', body: { status } }); setError(''); setRevision(r => r + 1); }
    catch (err) { if (err.status === 401) onExpired(); else setError(err.message); }
  }
  const alert = error && <p role="alert">{error}</p>;
  if (!result) return alert || <p>Loading…</p>;
  const { projects, issues } = result;
  const resolved = board ? issues.filter(i=>i.status==='Resolved').length : 0;
  if (id) return <>{alert}{path.endsWith('/edit') ? <IssueForm issue={issues} projects={projects} report={setError}/> : <Details issue={issues} report={setError} user={user}/>}</>;
  return <>{alert}<div className="heading"><h1>{board ? 'Kanban Board' : 'All Issues'}</h1><a className="primary" href="/issues/new">New Issue</a></div>
    <form className="filters" action={board ? '/board' : '/issues'}><label>Search<input name="q" defaultValue={query.get('q')} placeholder="Title or issue ID"/></label>
      <label>Project<select name="project" defaultValue={query.get('project') || ''}><option value="">All</option>{projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}</select></label>
      <SelectField name="status" values={statuses} initial={query.get('status')} blank/><SelectField name="priority" values={priorities} initial={query.get('priority')} blank/>
      <SelectField name="category" values={categories} initial={query.get('category')} blank/><button>Apply</button></form>
    {board && <section className="board-summary"><strong>Resolution progress</strong><Progress label="Board resolution" value={issues.length ? Math.round(resolved*100/issues.length) : 0}/><small>{resolved} of {issues.length} matching issues resolved</small></section>}
    {board ? <div className="board">{statuses.map(status => <section key={status}><h2><Dot color={statusColors[status]}/>{status} <small>{issues.filter(i => i.status === status).length}</small></h2>
      {issues.filter(i => i.status === status).map(issue => <article className="panel" key={issue._id}><small>{issue.issueId} · <Priority value={issue.priority}/></small><h2><a href={detailUrl(issue)}>{issue.title}</a></h2>
        <small className='project-name'><Dot color={projectColor(issue.project?._id)}/>{issue.project?.name}</small><select aria-label={'Status for ' + issue.issueId} value={issue.status} onChange={e => move(issue,e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></article>)}</section>)}</div>
      : <section className="panel table-wrap"><table><thead><tr>{['ID','Title','Project','Priority','Status','Reporter'].map(text => <th key={text}>{text}</th>)}</tr></thead>
        <tbody>{issues.map(issue => <tr key={issue._id}><td>{issue.issueId}</td><td><a href={detailUrl(issue)}>{issue.title}</a></td><td>{issue.project?.name}</td><td><Priority value={issue.priority}/></td><td>{issue.status}</td><td>{user.name}</td></tr>)}</tbody></table>{!issues.length && <p>No matching issues.</p>}</section>}
    {create && <IssueForm projects={projects} report={setError}/>}</>;
}
