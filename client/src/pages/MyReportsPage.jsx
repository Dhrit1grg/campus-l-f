import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { itemsApi } from '../api/items.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { Button, Card, EmptyState, Skeleton } from '../components/ui/index.js';

export default function MyReportsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['my-items'],
    queryFn: itemsApi.mine
  });

  const items = data?.items || [];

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
            <Button>
              <Plus size={16} /> Add report
            </Button>
          </Link>
        }
      />

      {isLoading && (
        <div className="grid-responsive">
          {[1, 2, 3].map(n => (
            <Card key={n} compact>
              <Skeleton height={140} />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <EmptyState
          title="You haven’t posted yet"
          description="Create your first lost or found report in under a minute."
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
                  {item.status === 'claimed' && (
                    <Button
                      size="sm"
                      variant="secondary"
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
