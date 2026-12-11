import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Brand, Workspace } from './components/Workspace.jsx';
import { Issues } from './components/Issues.jsx';
import { api } from './services/api.js';
import { Analytics } from './components/Analytics.jsx';
import './style.css';
import './analytics.css';

function AuthForm({ onSuccess }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try { onSuccess(await api('/auth/' + (register ? 'register' : 'login'), { method: 'POST', body })); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <main className="auth panel"><Brand/><h1>{register ? 'Create account' : 'Sign in'}</h1>
    <form onSubmit={submit}>{register && <label>Name<input name="name" autoComplete="name" required/></label>}
      <label>Email<input type="email" name="email" autoComplete="email" required/></label>
      <label>Password<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} required/></label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{register ? 'Create account' : 'Sign in'}</button>
    </form><button onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Back to sign in' : 'Create an account'}</button></main>;
}

function Projects({ data, refresh, report }) {
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      await api('/projects' + (edit._id ? '/' + edit._id : ''), { method: edit._id ? 'PATCH' : 'POST', body });
      setEdit(null); refresh();
    } catch (err) { report(err.message); }
    finally { setBusy(false); }
  }
  async function remove(project) {
    if (!window.confirm('Delete project “' + project.name + '”?')) return;
    try { await api('/projects/' + project._id, { method: 'DELETE' }); refresh(); }
    catch (err) { report(err.message); }
  }
  return <><div className="heading"><h1>Projects</h1><button className="primary" onClick={() => setEdit({})}>New project</button></div>
    {edit && <form key={edit._id || 'new'} className="panel" onSubmit={save}><h2>{edit._id ? 'Edit project' : 'Create project'}</h2>
      <label>Name<input name="name" defaultValue={edit.name} required maxLength={100}/></label>
      <label>Description<textarea name="description" defaultValue={edit.description} maxLength={2000}/></label>
      <div><button className="primary" disabled={busy}>Save project</button> <button type="button" onClick={() => setEdit(null)}>Cancel</button></div></form>}
    {data.map(project => <article className="panel" key={project._id}><h2><a href={'/projects/'+project._id}>{project.name}</a></h2><p>{project.description}</p><small>{project.issueCount} issues</small>
      <div><button onClick={() => setEdit(project)}>Edit</button> <button onClick={() => remove(project)}>Delete</button></div></article>)}
    {!data.length && !edit && <p>Create your first project to start tracking issues.</p>}</>;
}

function App() {
  const [user, setUser] = useState(undefined);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const projects = location.pathname === '/projects';
  const issues = location.pathname === '/board' || /^\/issues(?:\/|$)/.test(location.pathname);
  const refresh = () => { setError(''); setRevision(value => value + 1); };
  useEffect(() => {
    let active = true;
    const failure = err => {
      if (!active) return;
      if (err.status === 401) setUser(null);
      else setError(err.message);
    };
    if (user === undefined) api('/auth/me').then(value => active && setUser(value)).catch(failure);
    else if (user && projects) api('/projects').then(value => active && setData(value)).catch(failure);
    return () => { active = false; };
  }, [user, projects, revision]);
  const alert = error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>;
  if (user === undefined) return <main className="auth panel"><Brand/>{alert || <p>Connecting…</p>}</main>;
  if (!user) return <AuthForm onSuccess={value => { setData(null); setError(''); setUser(value); }}/>;
  async function signOut() {
    try { await api('/auth/logout', { method: 'POST' }); setUser(null); setData(null); }
    catch (err) { setError(err.message); }
  }
  if (issues) return <Workspace user={user} page={location.pathname === '/board' ? 'Kanban Board' : 'All Issues'} signOut={signOut}>{alert}<Issues user={user} onExpired={() => setUser(null)}/></Workspace>;
  const page = projects || location.pathname.startsWith('/projects/') ? 'Projects' : location.pathname === '/analytics' ? 'Analytics' : 'Overview';
  return <Workspace user={user} page={page} signOut={signOut}>{alert}{projects ? (data ? <Projects data={data} refresh={refresh} report={setError}/> : !error && <p>Loading…</p>) : <Analytics mode={page} user={user} onExpired={() => setUser(null)}/>}</Workspace>;
}

createRoot(document.getElementById('root')).render(<App/>);
