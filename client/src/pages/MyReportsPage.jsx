import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Plus } from 'lucide-react';
import { itemsApi } from '../api/items.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { Button, Card, EmptyState, Skeleton, Tabs } from '../components/ui/index.js';

export default function MyReportsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['my-items'],
    queryFn: itemsApi.mine
  });

  const allItems = data?.items || [];
  const items = allItems.filter(item => {
    if (tab === 'open') return item.status === 'open';
    if (tab === 'claimed') return ['claimed', 'verified'].includes(item.status);
    if (tab === 'closed') return ['returned', 'closed', 'expired'].includes(item.status);
    return true;
  });

  async function act(id, action, msg) {
    try {
      await itemsApi[action](id);
      await queryClient.invalidateQueries({ queryKey: ['my-items'] });
      toast.success(msg);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="YOUR ACTIVITY"
        title="My reports"
        description="Track your lost and found reports, verify claims, and close returned items."
        actions={
          <Link to="/app/report">
            <Button variant="accent">
              <Plus size={16} strokeWidth={2} /> Add report
            </Button>
          </Link>
        }
      />

      <Tabs
        tabs={[
          { key: 'all', label: `All (${allItems.length})` },
          {
            key: 'open',
            label: `Active (${allItems.filter(i => i.status === 'open').length})`
          },
          {
            key: 'claimed',
            label: `Claimed (${allItems.filter(i => ['claimed', 'verified'].includes(i.status)).length})`
          },
          {
            key: 'closed',
            label: `Returned / Closed (${allItems.filter(i => ['returned', 'closed', 'expired'].includes(i.status)).length})`
          }
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {isLoading && (
        <div className="grid-responsive">
          {[1, 2, 3].map(n => (
            <Card key={n} compact>
              <Skeleton height={160} />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <EmptyState
          icon={<FolderKanban size={22} />}
          title={tab === 'all' ? 'You haven’t posted yet' : 'Nothing in this tab'}
          description="Create a lost or found report in under a minute."
          action={
            <Link to="/app/report">
              <Button>Report an item</Button>
            </Link>
          }
        />
      )}

      {!isLoading && items.length > 0 && (
        <div className="grid-responsive">
          {items.map(item => (
            <ItemCard
              key={item._id}
              item={item}
              action={
                <div className="row-xs row-wrap">
                  <Link to={`/app/items/${item._id}`}>
                    <Button size="sm" variant="secondary">
                      View
                    </Button>
                  </Link>
                  {item.status === 'claimed' && (
                    <Button
                      size="sm"
                      onClick={() => act(item._id, 'verify', 'Claim verified.')}
                    >
                      Verify claim
                    </Button>
                  )}
                  {item.status === 'verified' && (
                    <Button
                      size="sm"
                      onClick={() => act(item._id, 'close', 'Report closed.')}
                    >
                      Confirm returned
                    </Button>
                  )}
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
