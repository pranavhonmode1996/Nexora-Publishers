import './StatsStrip.scss';
const stats = [['184', 'Peer-reviewed journals'], ['48,920', 'Open-access articles'], ['92,400+', 'Published authors'], ['142', 'Countries reached']];
export function StatsStrip() { return <section className="stats-strip" aria-label="Scholara publishing impact">{stats.map(([value, label]) => <div className="stats-strip__item" key={label}><strong>{value}</strong><span>{label}</span></div>)}</section>; }
