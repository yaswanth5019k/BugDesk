import {LayoutDashboard, CircleDot, Columns3, Folder, ChartNoAxesCombined, PanelLeft} from 'lucide-react';
import React, { useState } from 'react';

export function Brand() {
  return <strong className="brand"><span className="brand-icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m8 2 2 2m6-2-2 2M9 7V6a3 3 0 0 1 6 0v1M6 11a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0zM12 20v-9M6 13H2m16 0h4M3 5l4 4M21 5l-4 4M3 21l4-4m14 4-4-4"/></svg></span>BugDesk</strong>;
}

export function Workspace({ user, page, signOut, children }) {
  const [collapsed, setCollapsed] = useState(false);
  return <div className={'workspace' + (collapsed ? ' collapsed' : '')}>
    <aside><div className="brand-row"><Brand/><button aria-label="Toggle sidebar" onClick={() => setCollapsed(!collapsed)}><PanelLeft size={16}/></button></div>
      <nav>{[['Overview','/dashboard',LayoutDashboard],['All Issues','/issues',CircleDot],['Kanban Board','/board',Columns3],['Projects','/projects',Folder],['Analytics','/analytics',ChartNoAxesCombined]].map(([name, href, Icon]) => <a key={name} aria-label={name} aria-current={page === name ? 'page' : undefined} href={href}><Icon size={17} aria-hidden='true'/><b>{name}</b></a>)}</nav>
      <footer><strong>{user.name}</strong><small>{user.email}</small><button onClick={signOut}>Sign out</button></footer>
    </aside><section className="content"><header>Workspace <span>/</span> {page}</header><main>{children}</main></section>
  </div>;
}
