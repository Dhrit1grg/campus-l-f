import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, Flame, MapPin, Plus, Shield } from 'lucide-react';
import { itemsApi } from '../api/items.js';
import { getDropoffDesk } from '../utils/campusDesks.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { CampusZoneMap } from '../components/items/CampusZoneMap.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui/index.js';

export default function CampusMapPage() {
  const [selectedZone, setSelectedZone] = useState('Library');
  const [showHotspots, setShowHotspots] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['items', { page: 1, pageSize: 100 }],
    queryFn: () => itemsApi.list({ page: 1, pageSize: 100 })
  });

  const allItems = useMemo(() => data?.data || [], [data]);

  const counts = useMemo(() => {
    const map = {};
    for (const item of allItems) {
      map[item.zone] = (map[item.zone] || 0) + 1;
    }
    return map;
  }, [allItems]);

  const hotspots = useMemo(
    () =>
      Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4),
    [counts]
  );

  const zoneItems = useMemo(
    () => allItems.filter(item => item.zone === selectedZone),
    [allItems, selectedZone]
  );

  const deskInfo = getDropoffDesk(selectedZone);

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CAMPUS MAP"
        title="Explore reports & drop-off desks"
        description="Tap any building to inspect active reports, hotspot activity, and the nearest Security Desk."
        actions={
          <Link to="/app/report">
            <Button variant="accent">
              <Plus size={16} strokeWidth={2} /> Report an item
            </Button>
          </Link>
        }
      />

      <Card>
        <div className="stack-md">
          <div className="row-between row-wrap">
            <span className="row-xs text-sm">
              <MapPin size={16} color="var(--focus)" strokeWidth={1.75} />
              <span>
                Selected zone: <strong>{selectedZone}</strong> ({zoneItems.length} active)
              </span>
            </span>
            <div className="row-sm">
              <button
                type="button"
                className={`pill-chip ${showHotspots ? 'pill-chip--active' : ''}`}
                onClick={() => setShowHotspots(h => !h)}
              >
                <Flame size={13} /> Hotspot view
              </button>
              <Link
                to={`/app/browse?zone=${encodeURIComponent(selectedZone)}`}
                className="inline-link text-xs"
              >
                Open in Browse →
              </Link>
            </div>
          </div>
          <CampusZoneMap
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            counts={counts}
            showHotspots={showHotspots}
          />
        </div>
      </Card>

      <div className="grid-responsive">
        <Card compact>
          <div className="stack-xs">
            <div className="row-xs">
              <Shield size={16} color="var(--found)" />
              <strong className="text-sm">Nearest drop-off desk ({selectedZone})</strong>
            </div>
            <strong style={{ fontFamily: 'var(--font-display)' }}>{deskInfo.desk}</strong>
            <span className="row-xs text-xs text-muted">
              <Clock size={12} /> {deskInfo.hours}
            </span>
            <span className="text-xs text-muted">{deskInfo.walk}</span>
          </div>
        </Card>

        <Card compact>
          <div className="stack-xs">
            <div className="row-xs">
              <Flame size={16} color="var(--lost)" />
              <strong className="text-sm">Busiest campus hotspots</strong>
            </div>
            {hotspots.length === 0 ? (
              <span className="text-xs text-muted">No active reports yet.</span>
            ) : (
              <div className="row-xs row-wrap" style={{ paddingTop: 4 }}>
                {hotspots.map(([zoneName, count]) => (
                  <button
                    key={zoneName}
                    type="button"
                    className={`pill-chip ${selectedZone === zoneName ? 'pill-chip--active' : ''}`}
                    onClick={() => setSelectedZone(zoneName)}
                  >
                    <span>{zoneName}</span>
                    <Badge variant="neutral">{count}</Badge>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {isLoading ? (
        <div className="grid-responsive">
          {[1, 2, 3].map(n => (
            <Card key={n} compact>
              <Skeleton height={160} />
            </Card>
          ))}
        </div>
      ) : zoneItems.length === 0 ? (
        <EmptyState
          icon={<MapPin size={22} />}
          title={`No active reports in ${selectedZone}`}
          description="Select another building on the map or post a new report."
          action={
            <Link to={`/app/report?zone=${encodeURIComponent(selectedZone)}`}>
              <Button>Report in {selectedZone}</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid-responsive">
          {zoneItems.map(item => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
