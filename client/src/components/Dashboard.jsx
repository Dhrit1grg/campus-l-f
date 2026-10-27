import { useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useItems } from '../context/ItemsContext.jsx';
import ItemCard, { displayDate } from './ItemCard.jsx';
import MatchList from './MatchList.jsx';
import ReportForm from './ReportForm.jsx';

const zones = ['Main Gate', 'Admin Block', 'Academic Block', 'Library', 'Cafeteria', 'Sports Complex', 'Hostel A', 'Hostel B', 'Parking'];
const categories = ['Electronics', 'Bag', 'ID / Cards', 'Keys', 'Books', 'Clothing', 'Accessories', 'Bottle', 'Other'];
const views = { overview: 'Overview', report: 'Report an item', browse: 'Browse reports', matches: 'Smart matches', myreports: 'My reports' };

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const { items, mine, matches, loading, error, refresh } = useItems();
  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterZone, setFilterZone] = useState('all');
  const [toast, setToast] = useState('');

  const activeItems = items.filter(item => item.status !== 'closed');
  const filtered = useMemo(() => items.filter(item => {
    const text = (item.title + ' ' + item.description).toLowerCase();
    return item.status !== 'closed' && (filterType === 'all' || item.type === filterType) &&
      (filterCategory === 'all' || item.category === filterCategory) && (filterZone === 'all' || item.zone === filterZone) && text.includes(search.toLowerCase());
  }), [items, filterType, filterCategory, filterZone, search]);

  async function act(id, action) {
    try {
      await api('/items/' + id + '/' + action, { method: 'POST' });
      await refresh();
      setToast(action === 'claim' ? 'Claim request sent to the report owner.' : action === 'verify' ? 'Claim verified.' : 'Report closed.');
      setTimeout(() => setToast(''), 3500);
    } catch (error) { setToast(error.message); setTimeout(() => setToast(''), 3500); }
  }
  async function remove(item) {
    if (!window.confirm('Delete your report “' + item.title + '”?')) return;
    try { await api('/items/' + item._id, { method: 'DELETE' }); await refresh(); }
    catch (error) { setToast(error.message); setTimeout(() => setToast(''), 3500); }
  }

  return <div className="app-body">
    <aside className="sidebar">
      <a className="brand" href="#overview" onClick={() => setView('overview')}><span className="brand-mark">F</span><span>Findly</span></a>
      <nav>{Object.entries(views).map(([key, label]) => <button key={key} className={'nav-item ' + (view === key ? 'active' : '')} onClick={() => setView(key)}><span>{({ overview: '⌂', report: '＋', browse: '⌕', matches: '✦', myreports: '▤' })[key]}</span>{label}</button>)}</nav>
      <div className="sidebar-card"><div className="sidebar-spark">✦</div><strong>Findly Match System</strong><p>Rank reports by item details, nearby campus zones, dates, and description clues.</p></div>
      <button className="logout-btn" onClick={signOut}>↪ Sign out</button>
    </aside>
    <main className="app-main">
      <header className="topbar"><div><p className="top-kicker">CAMPUS LOST & FOUND</p><h2>{views[view]}</h2></div><div className="user-chip"><div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div><div><strong>{user.name}</strong><span>{user.email}</span></div></div></header>
      {error && <div className="form-message error">{error}</div>}
      {loading && <div className="loading-line">Loading campus reports…</div>}
      {!loading && view === 'overview' && <>
        <section className="hero-panel"><div><span className="eyebrow light">SMARTER THAN A NOTICE BOARD</span><h1>Turn lost-item reports into <span>ranked leads.</span></h1><p>Findly compares category, color, campus zone, dates and description to find possible matches.</p><div className="hero-actions"><button className="light-btn" onClick={() => setView('report')}>Report an item</button><button className="ghost-light-btn" onClick={() => setView('matches')}>View smart matches</button></div></div><div className="match-orbit"><div className="orbit-core"><b>{activeItems.length}</b><span>reports</span></div><div className="orbit-dot dot-a">⌖</div><div className="orbit-dot dot-b">✦</div><div className="orbit-dot dot-c">◈</div></div></section>
        <div className="stats-grid"><article className="stat-card"><div className="stat-icon lost">?</div><div><span>Open lost reports</span><strong>{activeItems.filter(x => x.type === 'lost' && x.status === 'open').length}</strong></div><small>Need a match</small></article><article className="stat-card"><div className="stat-icon found">✓</div><div><span>Open found reports</span><strong>{activeItems.filter(x => x.type === 'found' && x.status === 'open').length}</strong></div><small>Waiting for owner</small></article><article className="stat-card"><div className="stat-icon match">✦</div><div><span>Strong matches</span><strong>{matches.filter(x => x.score >= 65).length}</strong></div><small>Score ≥ 65%</small></article><article className="stat-card"><div className="stat-icon recovery">↗</div><div><span>Reports with a match</span><strong>{new Set(matches.flatMap(x => [String(x.lost._id), String(x.found._id)])).size}</strong></div><small>Open reports</small></article></div>
        <div className="content-grid"><section className="panel"><div className="panel-head"><div><span className="eyebrow">RECENT ACTIVITY</span><h3>Latest campus reports</h3></div><button className="text-btn" onClick={() => setView('browse')}>See all →</button></div><div className="report-list">{activeItems.slice(0, 5).map(item => <article className="report-row" key={item._id}><div className={'report-thumb ' + item.type}>✦</div><div className="report-main"><div className="report-title-line"><strong>{item.title}</strong><span className={'type-pill ' + item.type}>{item.type}</span></div><p>{item.category} · {item.color} · {item.zone}</p></div><time>{displayDate(item)}</time></article>)}{!activeItems.length && <div className="empty-small">No reports yet. Start by posting one or load the sample data.</div>}</div></section><section className="panel"><div className="panel-head"><div><span className="eyebrow">MATCH SYSTEM</span><h3>Scoring weights</h3></div><span className="live-pill"><i /> Server scored</span></div><div className="weight-list">{[['Category', 30], ['Color', 20], ['Zone', 20], ['Date', 15], ['Description', 15]].map(([label, value]) => <div key={label}><span>{label}</span><div className="weight-track"><i style={{ width: value + '%' }} /></div><b>{value}%</b></div>)}</div><div className="formula-box">Final score = sum of signal score × weight</div></section></div>
      </>}
      {!loading && view === 'report' && <><div className="section-intro"><span className="eyebrow">NEW REPORT</span><h1>Describe the item. We’ll compare the clues.</h1><p>Add the details you remember. Your live suggestions update as you type.</p></div><ReportForm onPublished={() => { setView('matches'); setToast('Report published.'); setTimeout(() => setToast(''), 3500); }} /></>}
      {!loading && view === 'browse' && <><div className="section-intro row-intro"><div><span className="eyebrow">CAMPUS REPORTS</span><h1>Browse active reports.</h1></div><button className="primary-btn narrow" onClick={() => setView('report')}>+ New report</button></div><div className="filter-bar panel"><input type="search" placeholder="Search title or description…" value={search} onChange={e => setSearch(e.target.value)} /><select value={filterType} onChange={e => setFilterType(e.target.value)}><option value="all">Lost & found</option><option value="lost">Lost only</option><option value="found">Found only</option></select><select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}><option value="all">All categories</option>{categories.map(x => <option key={x}>{x}</option>)}</select><select value={filterZone} onChange={e => setFilterZone(e.target.value)}><option value="all">All zones</option>{zones.map(x => <option key={x}>{x}</option>)}</select></div><div className="cards-grid">{filtered.map(item => <ItemCard key={item._id} item={item} action={item.type === 'found' && item.status === 'open' && String(item.reportedBy?._id) !== String(user.id) ? <button className="secondary-btn" onClick={() => act(item._id, 'claim')}>Claim item</button> : null} />)}{!filtered.length && <div className="panel empty-state"><strong>No reports match those filters</strong><p>Try widening your search or create a new report.</p></div>}</div></>}
      {!loading && view === 'matches' && <><div className="section-intro"><span className="eyebrow">SMART MATCHING</span><h1>Possible lost ↔ found matches.</h1><p>Each result includes a score breakdown for category, color, location, dates, and description.</p></div><MatchList matches={matches} /></>}
      {!loading && view === 'myreports' && <><div className="section-intro row-intro"><div><span className="eyebrow">YOUR ACTIVITY</span><h1>My reports</h1></div><button className="primary-btn narrow" onClick={() => setView('report')}>+ Add report</button></div><div className="cards-grid">{mine.map(item => <ItemCard key={item._id} item={item} action={<>
        {item.status === 'open' && <button className="delete-report-btn" onClick={() => remove(item)}>Delete report</button>}
        {item.status === 'claimed' && <button className="secondary-btn" onClick={() => act(item._id, 'verify')}>Verify claim{item.claimedBy?.name ? ' · ' + item.claimedBy.name : ''}</button>}
        {item.status === 'verified' && <button className="primary-btn narrow" onClick={() => act(item._id, 'close')}>Confirm returned · close</button>}
      </>} />)}{!mine.length && <div className="panel empty-state"><strong>You haven’t posted yet</strong><p>Create your first lost or found report.</p></div>}</div></>}
    </main>
    {toast && <div className="toast show">{toast}</div>}
  </div>;
}
