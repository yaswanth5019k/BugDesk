import React from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowDown, ArrowUp, Minus } from 'lucide-react';

export const statusColors = { Open: '#64748b', 'In Progress': '#2563eb', Testing: '#b45309', Resolved: '#15803d' };
export const priorityColors = { Critical: '#b91c1c', High: '#c2410c', Medium: '#a16207', Low: '#475569' };
const priorityIcons = { Critical: AlertTriangle, High: ArrowUp, Medium: Minus, Low: ArrowDown };
const indigo = '#4f46e5';
const green = '#15803d';
const tick = { fontSize: 11, fill: '#475569' };
const chartTip = { contentStyle: { border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12, boxShadow: '0 4px 14px #0f172a12' }, cursor: { fill: '#eef2ff', fillOpacity: .55 } };
const fmtDate = date => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const entries = values => Object.entries(values).map(([name, value]) => ({ name, value }));

export function Priority({ value }) {
  const Icon = priorityIcons[value] || Minus;
  return <span className="issue-tag" style={{ color: priorityColors[value] }}><Icon size={14}/>{value}</span>;
}
export function Dot({ color }) {
  return <i className="chart-dot" aria-hidden="true" style={{ backgroundColor: color }}/>;
}
export function Progress({ value, label }) {
  return <div className="progress-track" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><span style={{ width: value + '%' }}/></div>;
}
export function Card({ title, note, children, wide }) {
  return <section className={'panel chart-card' + (wide ? ' full-chart' : '')}><h2>{title}</h2>{note && <small>{note}</small>}{children}</section>;
}
function Plot({ label, children, height = 210 }) {
  return <div className="plot" aria-label={label} style={{ height }}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}
export function Activity({ daily, line = false }) {
  const Chart = line ? LineChart : AreaChart;
  const Series = line ? Line : Area;
  return <Card title={line ? 'Creation and resolution trends' : 'Issue Activity'} note="Daily creations and resolution events · UTC" wide>
    <div className="chart-key"><span><Dot color={indigo}/>Created</span><span><Dot color={green}/>Resolved</span></div>
    <Plot label="Daily issue activity"><Chart data={daily} margin={{ top: 12, right: 16, left: 0, bottom: 2 }}>
      <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 4"/><XAxis dataKey="date" tickFormatter={fmtDate} tick={tick} minTickGap={30} tickLine={false} axisLine={false}/>
      <YAxis allowDecimals={false} width={32} tick={tick} tickLine={false} axisLine={false}/><Tooltip {...chartTip} labelFormatter={fmtDate}/>
      {[['created','Created',indigo],['resolved','Resolved',green]].map(([key,name,color]) => <Series key={key} type="monotone" dataKey={key} name={name} stroke={color} strokeWidth={2.3} fill={line ? 'none' : color} fillOpacity={.08} dot={false} animationDuration={350}/>)}
    </Chart></Plot></Card>;
}
export function Spark({ daily, field, color }) {
  return <div className="spark" aria-label={'Daily ' + field}><ResponsiveContainer width="100%" height="100%"><LineChart data={daily}><Line type="monotone" dataKey={field} stroke={color} strokeWidth={2} dot={false} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>;
}
export function Distribution({ values, total }) {
  const data = entries(values);
  return <Card title="Issue Status" note="Current workflow distribution"><div className="ring"><Plot height={160} label="Status distribution"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={53} outerRadius={70} strokeWidth={2} animationDuration={350}>{data.map(v => <Cell key={v.name} fill={statusColors[v.name]}/>)}</Pie><Tooltip {...chartTip}/></PieChart></Plot>
    <div className="ring-center"><strong>{total}</strong><small>issues</small></div></div>
    <ul className="dist-list">{data.map(v => <li key={v.name}><span><Dot color={statusColors[v.name]}/>{v.name}</span><b>{v.value}</b><small>{total ? Math.round(1000*v.value/total)/10 : 0}%</small></li>)}</ul></Card>;
}
export function Breakdown({ values, priority }) {
  const data = (priority ? Object.keys(priorityColors) : Object.keys(values)).map(name => ({ name, value: values[name] || 0 }));
  return <Card title={priority ? 'Priority Distribution' : 'Category Breakdown'} note="Number of issues"><Plot height={priority ? 220 : 240} label="Issues by group"><BarChart layout="vertical" data={data} margin={{ right: 22, left: 0 }}>
    <CartesianGrid horizontal={false} stroke="#e2e8f0" strokeDasharray="3 4"/><XAxis type="number" allowDecimals={false} tick={tick} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={86} tick={tick} axisLine={false} tickLine={false}/><Tooltip {...chartTip}/>
    <Bar dataKey="value" name="Issues" barSize={16} radius={[0,4,4,0]} animationDuration={350}>{data.map(v => <Cell key={v.name} fill={priority ? priorityColors[v.name] : indigo}/>)}</Bar></BarChart></Plot></Card>;
}
export function ProjectBars({ rows }) {
  return <Card title="Project Progress" note="Resolved issues as a share of each project">{!rows.length && <p>No projects in this view.</p>}{rows.map(p => <div className="project-meter" key={p.id}><div><a href={'/projects/'+p.id}>{p.name}</a><strong>{p.percent}%</strong></div><Progress label={p.name} value={p.percent}/><small>{p.total} total · {p.Resolved} resolved · {p.remaining} remaining</small></div>)}</Card>;
}
export function Comparison({ rows }) {
  return <Card title="Project Comparison" note="Issue counts by workflow status">{rows.length ? <Plot height={Math.max(160, rows.length*44+40)} label="Status counts by project"><BarChart data={rows} layout="vertical"><CartesianGrid horizontal={false} stroke="#e2e8f0"/><XAxis type="number" allowDecimals={false} tick={tick}/><YAxis dataKey="name" type="category" width={82} tick={tick} tickFormatter={n => n.length>12 ? n.slice(0,11)+'…' : n}/><Tooltip {...chartTip}/>{Object.entries(statusColors).map(([name,color]) => <Bar key={name} name={name} dataKey={name} stackId="status" fill={color} barSize={16} animationDuration={350}/>)}</BarChart></Plot> : <p>No projects in this view.</p>}<div className="chart-key">{Object.entries(statusColors).map(([name,color]) => <span key={name}><Dot color={color}/>{name}</span>)}</div></Card>;
}
export function Rate({ data }) {
  return <Card title="Resolution Rate" note="Currently resolved issues"><div className="rate-ring" role="img" aria-label={data.resolutionRate+' percent resolved'}><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#eef2ff" strokeWidth="8"/><circle cx="50" cy="50" r="42" fill="none" stroke={indigo} strokeWidth="8" pathLength="100" strokeDasharray={data.resolutionRate+' 100'} transform="rotate(-90 50 50)"/></svg><strong>{data.resolutionRate}%</strong></div><p className="centered">{data.status.Resolved} of {data.total} issues resolved</p></Card>;
}
