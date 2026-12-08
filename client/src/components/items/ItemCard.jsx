import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Package } from 'lucide-react';
import { getItemThumb } from '../../utils/itemImages.js';
import { Badge, Card } from '../ui/index.js';

const COLOR_HEX = {
  Black: '#1E293B',
  White: '#F8FAFC',
  Blue: '#5E747F',
  Red: '#C2492F',
  Green: '#1E7A57',
  Grey: '#8A8475',
  Brown: '#7C4A2D',
  Yellow: '#F2A900',
  Pink: '#D9777F',
  Silver: '#CFC8B8',
  Gold: '#B7791F',
  Multicolor: 'conic-gradient(#C2492F, #F2A900, #1E7A57, #7C4A2D, #1C1B18, #FAF8F4, #C2492F)'
};

export function ItemCard({ item, action, matchScore, layout = 'grid' }) {
  const thumb = getItemThumb(item);
  const [broken, setBroken] = useState(false);
  const relDate = item.createdAt
    ? formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })
    : '';

  return (
    <Card compact interactive>
      <div
        className={layout === 'list' ? 'row-md row-wrap' : 'stack-sm'}
        style={{ height: '100%', justifyContent: 'space-between' }}
      >
        <Link
          to={`/app/items/${item._id}`}
          className={layout === 'list' ? 'row-md' : 'stack-sm'}
          style={{ flex: 1, minWidth: 0 }}
        >
          <div
            style={{
              width: layout === 'list' ? 96 : '100%',
              height: layout === 'list' ? 84 : 168,
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              position: 'relative'
            }}
          >
            {thumb && !broken ? (
              <img
                src={thumb}
                alt={item.title}
                loading="lazy"
                onError={() => setBroken(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <Package size={28} color="var(--text-3)" />
            )}
            {typeof matchScore === 'number' && (
              <span style={{ position: 'absolute', top: 8, right: 8 }}>
                <Badge variant="primary">{matchScore}% match</Badge>
              </span>
            )}
          </div>

          <div className="stack-xs" style={{ flex: 1, minWidth: 0 }}>
            <div className="row-between row-wrap">
              <Badge variant={item.type === 'lost' ? 'lost' : 'found'}>
                {item.type === 'lost' ? 'Lost' : 'Found'}
              </Badge>
              <Badge variant={item.status === 'open' ? 'neutral' : 'info'}>{item.status}</Badge>
            </div>
            <strong
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-base)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {item.title}
            </strong>
            <div className="row-sm row-wrap text-xs text-muted">
              <span className="row-xs">
                <MapPin size={13} strokeWidth={1.75} /> {item.zone}
              </span>
              <span className="row-xs">
                <span
                  aria-hidden="true"
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: COLOR_HEX[item.color] || '#8A8475',
                    border: '1px solid var(--border-strong)'
                  }}
                />
                {item.color}
              </span>
              {relDate && <span>· {relDate}</span>}
            </div>
          </div>
        </Link>

        {action && <div style={{ marginTop: layout === 'list' ? 0 : 'var(--space-2)' }}>{action}</div>}
      </div>
    </Card>
  );
}
