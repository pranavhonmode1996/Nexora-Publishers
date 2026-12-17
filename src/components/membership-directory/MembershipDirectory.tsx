'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionLink } from '@/components/button/ActionLink';
import './MembershipDirectory.scss';

type Member = { name: string; institution: string; journal: string; id: string; country: string; term: string; status: 'Active'|'Expired'; initials: string; tone: string; image?: string };
const members: Member[] = [
  { name: 'Dr. Elena Rostova', institution: 'Karolinska Institute', journal: 'J. Cancer Research Reviews', id: 'KI/ONC/2027', country: 'Sweden', term: '2026–27', status: 'Active', initials: 'ER', tone: 'rose', image: '/images/avatar-elena.jpg' },
  { name: 'Prof. Marcus Vance', institution: 'ETH Zurich', journal: 'Cardiovascular Horizons', id: 'ETH/CRD/2027', country: 'Switzerland', term: '2026–27', status: 'Active', initials: 'MV', tone: 'blue', image: '/images/avatar-marcus.jpg' },
  { name: 'Dr. Kenji Takahashi', institution: 'University of Tokyo', journal: 'Applied Neural Engineering', id: 'UTK/NEU/2025', country: 'Japan', term: '2025–26', status: 'Expired', initials: 'KT', tone: 'gold' },
];
const directoryIconPaths: Record<string, string> = {
  download: 'M12 3v12 M7 10l5 5 5-5 M5 21h14',
  search: 'M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5z M10.5 14a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  table: 'M4 5h16v14H4z M4 10h16 M10 5v14',
  grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
};
function DirectoryIcon({ name }: { name: keyof typeof directoryIconPaths }) {
  return <svg className="member-directory-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={directoryIconPaths[name]} /></svg>;
}
function MemberAvatar({ member }: { member: Member }) {
  return <span className={`member-avatar member-avatar--${member.tone}`} aria-hidden="true">{member.image ? <img src={member.image} alt="" /> : member.initials}</span>;
}
export function MembershipDirectory() {
  const [search, setSearch] = useState(''); const [journal, setJournal] = useState(''); const [country, setCountry] = useState(''); const [year, setYear] = useState(''); const [view, setView] = useState<'table'|'grid'>('table');
  const filtered = useMemo(() => members.filter(m => (!search || `${m.name} ${m.institution} ${m.id} ${m.country}`.toLowerCase().includes(search.toLowerCase())) && (!journal || m.journal === journal) && (!country || m.country === country) && (!year || m.term === year)), [search,journal,country,year]);
  const exportCsv = () => { const rows = [['Member','Institution','Journal','Membership ID','Country','Term','Status'], ...filtered.map(m=>[m.name,m.institution,m.journal,m.id,m.country,m.term,m.status])]; const csv=rows.map(row=>row.map(value=>`"${value.replaceAll('"','""')}"`).join(',')).join('\r\n'); const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); const link=document.createElement('a');link.href=url;link.download='scholara-membership-directory.csv';link.click();URL.revokeObjectURL(url); };
  return <div className="membership-directory"><header className="member-directory-heading"><div><h1>Membership Holders Directory</h1><p>Verified active and historical Scholara members worldwide.</p></div><button type="button" className="export-button" onClick={exportCsv}><DirectoryIcon name="download" /> Export Directory CSV</button></header>
    <section className="member-directory-stats" aria-label="Directory statistics"><div><strong>3,842</strong><span>Active members</span></div><div><strong>94</strong><span>Countries represented</span></div><div><strong>184</strong><span>Participating journals</span></div></section>
    <section className="member-directory-results" aria-label="Member directory"><div className="member-directory-controls"><label className="member-directory-search"><DirectoryIcon name="search" /><span className="visually-hidden">Search members</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, institution, or Member ID…" /></label><label><span className="visually-hidden">Filter by journal</span><select value={journal} onChange={e=>setJournal(e.target.value)}><option value="">All Journals</option>{[...new Set(members.map(m=>m.journal))].map(v=><option key={v}>{v}</option>)}</select></label><label><span className="visually-hidden">Filter by country</span><select value={country} onChange={e=>setCountry(e.target.value)}><option value="">All Countries</option>{[...new Set(members.map(m=>m.country))].map(v=><option key={v}>{v}</option>)}</select></label><label><span className="visually-hidden">Filter by membership year</span><select value={year} onChange={e=>setYear(e.target.value)}><option value="">Any year</option>{[...new Set(members.map(m=>m.term))].map(v=><option key={v}>{v}</option>)}</select></label><div className="member-view-toggle" role="group" aria-label="Directory display"><button type="button" aria-pressed={view==='table'} className={view==='table'?'is-active':''} onClick={()=>setView('table')} aria-label="Table view"><DirectoryIcon name="table" /></button><button type="button" aria-pressed={view==='grid'} className={view==='grid'?'is-active':''} onClick={()=>setView('grid')} aria-label="Grid view"><DirectoryIcon name="grid" /></button></div></div>
      <p className="member-result-count" aria-live="polite">Showing <strong>{filtered.length}</strong> members</p>
      {filtered.length ? view==='table' ? <div className="member-table-wrap"><table><thead><tr><th scope="col">#</th><th scope="col">MEMBER</th><th scope="col">JOURNAL</th><th scope="col">MEMBERSHIP ID</th><th scope="col">COUNTRY</th><th scope="col">TERM &amp; STATUS</th></tr></thead><tbody>{filtered.map((m,i)=><tr key={m.id}><td>{i+1}</td><th scope="row"><MemberAvatar member={m} /><span className="member-identity"><strong>{m.name}</strong><small>{m.institution}</small></span></th><td>{m.journal}</td><td><code>{m.id}</code></td><td>{m.country}</td><td><span>{m.term}</span><span className={`member-status member-status--${m.status.toLowerCase()}`}>{m.status}</span></td></tr>)}</tbody></table></div> : <div className="member-grid">{filtered.map(m=><article key={m.id}><MemberAvatar member={m} /><span className={`member-status member-status--${m.status.toLowerCase()}`}>{m.status}</span><h2>{m.name}</h2><p>{m.institution}</p><dl><div><dt>Journal</dt><dd>{m.journal}</dd></div><div><dt>Member ID</dt><dd><code>{m.id}</code></dd></div><div><dt>Country · Term</dt><dd>{m.country} · {m.term}</dd></div></dl></article>)}</div> : <div className="member-empty"><DirectoryIcon name="search" /><h2>No members found</h2><p>Adjust your filters or search for a different member.</p><button type="button" onClick={()=>{setSearch('');setJournal('');setCountry('');setYear('');}}>Clear filters</button></div>}
    </section><aside className="member-join"><div><h2>Join as a Scholara Member</h2><p>Get your verified Member ID and unlimited APC waivers.</p></div><ActionLink href="/membership">View plans <span aria-hidden="true">→</span></ActionLink></aside>
  </div>;
}
