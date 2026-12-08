import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Package } from 'lucide-react';
import { Badge, Card } from '../ui/index.js';

const COLOR_HEX = {
  Black: '#1E293B',
  White: '#F8FAFC',
  Blue: '#3B82F6',
  Red: '#EF4444',
  Green: '#10B981',
  Grey: '#64748B',
  Brown: '#92400E',
  Yellow: '#F59E0B',
  Pink: '#EC4899',
  Silver: '#CBD5E1',
  Gold: '#D97706',
  Multicolor: 'linear-gradient(135deg,#F59E0B,#10B981,#3B82F6)'
};

export function ItemCard({ item, action, matchScore, layout = 'grid' }) {
  const thumb = item.photos?.[0]?.thumbUrl || item.photoUrl;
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
              height: layout === 'list' ? 84 : 156,
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              background: 'var(--color-surface-muted)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              position: 'relative'
            }}
          >
            {thumb ? (
              <img
                src={thumb}
                alt={item.title}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <Package size={28} color="var(--color-text-subtle)" />
            )}
            {typeof matchScore === 'number' && (
              <span style={{ position: 'absolute', top: 8, right: 8 }}>
                <Badge variant="primary">{matchScore}% match</Badge>
              </span>
            )}
          </div>

          <div className="stack-xs" style={{ minWidth: 0 }}>
            <div className="row-between row-wrap">
              <Badge variant={item.type === 'lost' ? 'lost' : 'found'}>
                {item.type === 'lost' ? 'Lost' : 'Found'}
              </Badge>
              <Badge variant={item.status === 'open' ? 'neutral' : 'info'}>{item.status}</Badge>
            </div>
            <strong
              style={{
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
                <MapPin size={13} /> {item.zone}
              </span>
              <span className="row-xs">
                <span
                  aria-hidden="true"
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: COLOR_HEX[item.color] || '#94A3B8',
                    border: '1px solid var(--color-border-strong)'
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
