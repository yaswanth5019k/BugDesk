import React, { useEffect, useState } from 'react';
import { Activity as ActivityIcon, CircleCheck, CircleDot, Layers, Plus, Timer } from 'lucide-react';
import { api } from '../services/api.js';
import { Activity, Breakdown, Card, Comparison, Distribution, Priority, ProjectBars, Rate, Spark } from './Charts.jsx';

export function Analytics({ mode, user, onExpired }) {
  const detailed = mode === 'Analytics';
  const projectId = mode === 'Projects' ? location.pathname.split('/')[2] : '';
  const [project, setProject] = useState(projectId);
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const query = new URLSearchParams({ days, cohort: detailed ? 'period' : 'all', project });
        const next = await api('/analytics?' + query);
        if (active) { setData(next); setError(''); }
      } catch (err) {
        if (!active) return;
        if (err.status === 401) onExpired();
        else setError(err.message);
      }
    }
    setData(null);
    load();
    window.addEventListener('focus', load);
    window.addEventListener('pageshow', load);
    return () => { active = false; window.removeEventListener('focus', load); window.removeEventListener('pageshow', load); };
  }, [project, days, detailed, revision]);
  if (error) return <p role="alert">{error} <button onClick={() => setRevision(v => v+1)}>Retry</button></p>;
  if (!data) return <p role="status">Loading analytics…</p>;
  const title = detailed ? 'Analytics' : projectId ? data.projects[0].name : 'Welcome back, ' + user.name;
  const metrics = [
    ['Total Issues', data.total, Layers, 'Reported issues', 'created'],
    ['Unresolved', data.total-data.status.Resolved, CircleDot, data.status.Open+' open · '+data.status.Testing+' testing'],
    detailed ? ['Avg. resolution', data.averageHours === null ? '—' : (Math.round(data.averageHours*10)/10)+' h', Timer, 'Creation to latest resolution']
      : ['In Progress', data.status['In Progress'], ActivityIcon, 'Currently being worked on'],
    ['Resolved', data.status.Resolved, CircleCheck, data.resolutionRate+'% of issues', 'resolved']
  ];
  return <div className="insights"><div className="insight-heading"><div><h1>{title}</h1><p>{detailed ? 'Counts cover issues created in the selected period. Trends include every resolution event in that period.' : projectId ? 'Issue activity and completion for this project.' : 'Issue activity and project progress across your workspace.'}</p></div>
    {!detailed && <a className="primary" href="/issues/new"><Plus size={16}/> New Issue</a>}</div>
    <div className="insight-filters"><label>{detailed ? 'Date range' : 'Activity period'}<select aria-label={detailed ? "Date range" : "Activity period"} value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90].map(n=><option key={n} value={n}>Last {n} days</option>)}</select></label>
    {detailed && <label>Project<select aria-label="Project" value={project} onChange={e=>setProject(e.target.value)}><option value="">All projects</option>{data.choices.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}</select></label>}</div>
    <div className="metrics">{metrics.map(([label,value,Icon,note,field])=><section className="panel metric" key={label}><div className="metric-label"><span>{label}</span><Icon size={17}/></div><strong>{value}</strong><small>{note}</small>{field && data.daily.some(d=>d[field]>0) && <><Spark daily={data.daily} field={field} color={field==='created'?'#4f46e5':'#15803d'}/><small className="spark-caption">{days}-day {field==='created'?'creations':'resolutions'}</small></>}</section>)}</div>
    <div className="insight-grid"><Activity daily={data.daily} line={detailed}/><Distribution values={data.status} total={data.total}/><Breakdown values={data.priority} priority/>
    {detailed && <Breakdown values={data.category}/>}<Rate data={data}/><ProjectBars rows={data.projects}/>{!projectId && <Comparison rows={data.projects}/>}
    {!detailed && <Card title="Recent Issues" wide>{data.recent.length ? <div className="table-wrap"><table><thead><tr>{['ID','Title','Priority','Status','Reporter'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{data.recent.map(i=><tr key={i._id}><td>{i.issueId}</td><td><a href={'/issues/'+i.issueId}>{i.title}</a></td><td><Priority value={i.priority}/></td><td>{i.status}</td><td>{user.name}</td></tr>)}</tbody></table></div> : <p>No issues reported yet.</p>}</Card>}</div>
  </div>;
}
