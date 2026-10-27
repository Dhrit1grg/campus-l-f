import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useItems } from '../context/ItemsContext.jsx';

const categories = ['Electronics', 'Bag', 'ID / Cards', 'Keys', 'Books', 'Clothing', 'Accessories', 'Bottle', 'Other'];
const colors = ['Black', 'White', 'Blue', 'Red', 'Green', 'Grey', 'Brown', 'Yellow', 'Pink', 'Silver', 'Gold', 'Multicolor'];
const zones = ['Main Gate', 'Admin Block', 'Academic Block', 'Library', 'Cafeteria', 'Sports Complex', 'Hostel A', 'Hostel B', 'Parking'];
const today = new Date().toLocaleDateString('en-CA');
const initial = { type: 'lost', category: '', color: '', zone: '', dateFrom: today, dateTo: today, title: '', description: '', contactPreference: 'Email' };

export default function ReportForm({ onPublished }) {
  const [form, setForm] = useState(initial);
  const [photo, setPhoto] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { setPreviewDraft, suggestions, previewLoading, refresh } = useItems();

  useEffect(() => {
    setPreviewDraft(form);
    return () => setPreviewDraft(null);
  }, [form, setPreviewDraft]);

  function update(key, value) { setForm(previous => ({ ...previous, [key]: value })); }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (photo) data.append('photo', photo);
    try {
      const result = await api('/items', { method: 'POST', body: data });
      await refresh();
      setMessage('Report published. ' + (result.matches?.length ? 'We found ' + result.matches.length + ' possible match' + (result.matches.length === 1 ? '.' : 'es.') : 'We will keep looking for a match.'));
      setForm({ ...initial, dateFrom: today, dateTo: today }); setPhoto(null);
      setPreviewDraft(null);
      onPublished();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  const scoreText = suggestions.length ? 'Top suggestion · ' + suggestions[0].score + '%' : 'No strong suggestions yet';
  return <div className="report-layout">
    <form id="itemForm" className="panel report-form" onSubmit={submit}>
      <div className="type-toggle">
        <button type="button" className={'type-btn ' + (form.type === 'lost' ? 'active' : '')} onClick={() => update('type', 'lost')}>I lost an item</button>
        <button type="button" className={'type-btn ' + (form.type === 'found' ? 'active' : '')} onClick={() => update('type', 'found')}>I found an item</button>
      </div>
      <div className="form-grid">
        <label>Category<select value={form.category} required onChange={e => update('category', e.target.value)}><option value="">Choose category</option>{categories.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Primary color<select value={form.color} required onChange={e => update('color', e.target.value)}><option value="">Choose color</option>{colors.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Campus zone<select value={form.zone} required onChange={e => update('zone', e.target.value)}><option value="">Choose zone</option>{zones.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Date from<input type="date" value={form.dateFrom} required max={form.dateTo || today} onChange={e => update('dateFrom', e.target.value)} /></label>
        <label>Date to<input type="date" value={form.dateTo} required min={form.dateFrom} max={today} onChange={e => update('dateTo', e.target.value)} /></label>
      </div>
      <label>Short title<input value={form.title} onChange={e => update('title', e.target.value)} maxLength="70" required placeholder="e.g. Black HP laptop backpack" /></label>
      <label>Description<textarea rows="4" value={form.description} onChange={e => update('description', e.target.value)} maxLength="700" required placeholder="Add a brand, sticker, scratch, keychain or another unique detail…" /><span className="char-count">{form.description.length}/700</span></label>
      <div className="form-grid">
        <label>Contact preference<select value={form.contactPreference} onChange={e => update('contactPreference', e.target.value)}><option>Email</option><option>Campus security desk</option><option>Class representative</option></select></label>
        <label>Photo (optional)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setPhoto(e.target.files?.[0] || null)} />{photo && <small>{photo.name} · {(photo.size / 1024 / 1024).toFixed(1)} MB</small>}</label>
      </div>
      {message && <div className="form-message success">{message}</div>}
      <button className="primary-btn" disabled={busy}>{busy ? 'Publishing…' : 'Publish report & find matches ✦'}</button>
    </form>
    <aside className="panel tips-panel live-panel">
      <span className="eyebrow">LIVE SUGGESTIONS</span>
      <h3>{previewLoading ? 'Comparing reports…' : scoreText}</h3>
      <p className="muted">Suggestions update as you enter details. Scores are calculated by the server.</p>
      {suggestions.length ? suggestions.slice(0, 4).map((match, index) => <article className="suggestion" key={match.item._id}>
        <div className="suggestion-score">{match.score}%</div><div><strong>{match.item.title}</strong><small>{match.item.type} · {match.item.zone} · {match.item.category}</small></div>
      </article>) : <div className="empty-small">Choose a few clues to see possible matches.</div>}
      <div className="weight-list compact"><div><span>Category</span><b>30%</b></div><div><span>Color</span><b>20%</b></div><div><span>Zone proximity</span><b>20%</b></div><div><span>Date window</span><b>15%</b></div><div><span>Description</span><b>15%</b></div></div>
    </aside>
  </div>;
}
