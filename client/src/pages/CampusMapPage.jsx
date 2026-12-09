import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Plus } from 'lucide-react';
import { itemsApi } from '../api/items.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { CampusZoneMap } from '../components/items/CampusZoneMap.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { Button, Card, EmptyState, Skeleton } from '../components/ui/index.js';

export default function CampusMapPage() {
  const [selectedZone, setSelectedZone] = useState('Library');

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

  const zoneItems = useMemo(
    () => allItems.filter(item => item.zone === selectedZone),
    [allItems, selectedZone]
  );

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CAMPUS MAP"
        title="Explore reports by campus zone"
        description="Tap any building on the map to inspect lost and found items reported there."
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
            <Link
              to={`/app/browse?zone=${encodeURIComponent(selectedZone)}`}
              className="inline-link text-xs"
            >
              Open in Browse →
            </Link>
          </div>
          <CampusZoneMap
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            counts={counts}
          />
        </div>
      </Card>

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
