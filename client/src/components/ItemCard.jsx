export function displayDate(item) {
  const from = String(item.dateFrom || '').slice(0, 10);
  const to = String(item.dateTo || item.dateFrom || '').slice(0, 10);
  if (!from) return 'Date not set';
  return from === to ? from : from + ' – ' + to;
}

export default function ItemCard({ item, action }) {
  const owner = item.reportedBy?.name || 'Student';
  return <article className="item-card">
    <div className="card-top"><div className={'item-symbol ' + item.type}>{item.category === 'Electronics' ? '⌁' : item.category === 'Bag' ? '▣' : '✦'}</div><span className={'type-pill ' + item.type}>{item.type}</span></div>
    {item.photoUrl && <img className="item-photo" src={item.photoUrl} alt="Reported item" />}
    <span className="card-category">{item.category} · {item.color}</span>
    <h3>{item.title}</h3><p>{item.description}</p>
    <div className="card-meta"><span>⌖ {item.zone}</span><span>◷ {displayDate(item)}</span></div>
    <div className="card-foot"><span>Reported by {owner}</span><b className={'status-pill status-' + item.status}>{item.status}</b></div>
    {action && <div className="owner-actions">{action}</div>}
  </article>;
}
