import { useState } from 'react';
import { displayDate } from './ItemCard.jsx';

const labels = { category: 'Category', color: 'Color', zone: 'Zone proximity', date: 'Date window', description: 'Description' };

export function MatchExplanation({ match, onClose }) {
  if (!match) return null;
  return <div className="modal" onClick={onClose}>
    <div className="modal-card match-modal-card" onClick={event => event.stopPropagation()}>
      <button className="modal-close" onClick={onClose}>×</button>
      <span className="eyebrow">MATCH EXPLANATION</span><h3>{match.score}% match</h3>
      <div className="compare-box"><div><span>LOST</span><strong>{match.lost?.title || match.item?.title}</strong><small>{match.lost?.zone || match.item?.zone} · {displayDate(match.lost || match.item)}</small></div><div className="compare-arrow">↔</div><div><span>FOUND</span><strong>{match.found?.title || match.item?.title}</strong><small>{match.found?.zone || match.item?.zone} · {displayDate(match.found || match.item)}</small></div></div>
      <div className="signals">{Object.entries(labels).map(([key, label]) => <div className="signal-row" key={key}><span>{label}<small>{match.weights?.[key] || (key === 'category' ? 30 : key === 'color' ? 20 : key === 'zone' ? 20 : 15)}% weight</small></span><div className="signal-track"><i style={{ width: (match.signals?.[key] || 0) + '%' }} /></div><b>{match.signals?.[key] || 0}%</b></div>)}</div>
      <p className="explanation-note">The total is the weighted combination of the five signal scores. Campus proximity uses the number of graph connections between zones; dates receive full credit when the reported windows overlap.</p>
    </div>
  </div>;
}

export default function MatchList({ matches }) {
  const [selected, setSelected] = useState(null);
  if (!matches.length) return <div className="panel empty-state"><div>✦</div><strong>No smart matches yet</strong><p>Post both lost and found reports to see ranked suggestions.</p></div>;
  return <>
    <div className="match-pairs">{matches.map((match, index) => {
      const lost = match.lost || (match.item.type === 'lost' ? match.item : null);
      const found = match.found || (match.item.type === 'found' ? match.item : null);
      return <article className="match-card" key={(lost?._id || 'l') + '-' + (found?._id || 'f') + '-' + index}>
        <div className="match-score-ring" style={{ '--score': (match.score * 3.6) + 'deg' }}><div><b>{match.score}%</b><span>{match.score >= 80 ? 'Excellent' : match.score >= 65 ? 'Strong' : 'Possible'} match</span></div></div>
        <div className="pair-side"><span className="type-pill lost">lost</span><strong>{lost?.title}</strong><p>{lost?.zone} · {displayDate(lost)}</p></div>
        <div className="pair-connector"><span>✦</span><i /><small>weighted match</small></div>
        <div className="pair-side"><span className="type-pill found">found</span><strong>{found?.title}</strong><p>{found?.zone} · {displayDate(found)}</p></div>
        <button className="explain-btn" onClick={() => setSelected(match)}>Explain score →</button>
      </article>;
    })}</div>
    <MatchExplanation match={selected} onClose={() => setSelected(null)} />
  </>;
}
