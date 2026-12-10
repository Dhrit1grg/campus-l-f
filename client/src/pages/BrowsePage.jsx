import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { BellRing, LayoutGrid, List, Plus, X } from 'lucide-react';
import { authApi } from '../api/auth.js';
import { itemsApi, metaApi } from '../api/items.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import {
  Button,
  Card,
  EmptyState,
  InlineLoader,
  Input,
  Pagination,
  Select,
  Skeleton
} from '../components/ui/index.js';

export default function BrowsePage() {
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [type, setType] = useState(params.get('type') || 'all');
  const [category, setCategory] = useState(params.get('category') || 'all');
  const [color, setColor] = useState(params.get('color') || 'all');
  const [zone, setZone] = useState(params.get('zone') || 'all');
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [dateFrom, setDateFrom] = useState(params.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(params.get('dateTo') || '');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [layout, setLayout] = useState('grid');

  useEffect(() => {
    setSearch(params.get('search') || '');
    setType(params.get('type') || 'all');
    setCategory(params.get('category') || 'all');
    setColor(params.get('color') || 'all');
    setZone(params.get('zone') || 'all');
    setStatus(params.get('status') || 'all');
    setDateFrom(params.get('dateFrom') || '');
    setDateTo(params.get('dateTo') || '');
    setPage(1);
  }, [params]);

  const debouncedSearch = useDebounce(search, 300);

  const { data: meta } = useQuery({ queryKey: ['meta'], queryFn: metaApi.get });
  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: [
      'items',
      { type, category, color, zone, status, dateFrom, dateTo, sort, page, search: debouncedSearch }
    ],
    queryFn: () =>
      itemsApi.list({
        type,
        category,
        color,
        zone,
        status,
        dateFrom,
        dateTo,
        sort,
        page,
        pageSize: 18,
        search: debouncedSearch
      }),
    placeholderData: keepPreviousData
  });

  const items = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / 18));

  const zones = meta?.zones?.map(z => z.name) || [];
  const categories = meta?.categories?.map(c => c.name) || [];
  const colors = meta?.colors || [];

  function clearAll() {
    setSearch('');
    setType('all');
    setCategory('all');
    setColor('all');
    setZone('all');
    setStatus('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    setParams({});
  }

  const activeFilters = [
    type !== 'all' && {
      key: 'type',
      label: `Type: ${type}`,
      clear: () => {
        setType('all');
        setPage(1);
      }
    },
    category !== 'all' && {
      key: 'category',
      label: category,
      clear: () => {
        setCategory('all');
        setPage(1);
      }
    },
    color !== 'all' && {
      key: 'color',
      label: color,
      clear: () => {
        setColor('all');
        setPage(1);
      }
    },
    zone !== 'all' && {
      key: 'zone',
      label: zone,
      clear: () => {
        setZone('all');
        setPage(1);
      }
    },
    status !== 'all' && {
      key: 'status',
      label: `Status: ${status}`,
      clear: () => {
        setStatus('all');
        setPage(1);
      }
    },
    dateFrom && {
      key: 'dateFrom',
      label: `From: ${dateFrom}`,
      clear: () => {
        setDateFrom('');
        setPage(1);
      }
    },
    dateTo && {
      key: 'dateTo',
      label: `To: ${dateTo}`,
      clear: () => {
        setDateTo('');
        setPage(1);
      }
    },
    debouncedSearch && {
      key: 'search',
      label: `"${debouncedSearch}"`,
      clear: () => {
        setSearch('');
        setPage(1);
      }
    }
  ].filter(Boolean);

  const canSaveAlert =
    type !== 'all' || category !== 'all' || zone !== 'all' || Boolean(debouncedSearch);

  async function handleSaveAlert() {
    try {
      await authApi.createSavedAlert({
        query: debouncedSearch,
        type,
        category,
        zone
      });
      toast.success('Search alert saved! We will notify you when matching items are posted.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CAMPUS REPORTS"
        title="Browse active reports"
        description={`${total} active ${total === 1 ? 'report' : 'reports'} across campus`}
        actions={
          <div className="row-sm">
            {isFetching && !isLoading && <InlineLoader label="Updating…" />}
            <Link to="/app/report">
              <Button>
                <Plus size={16} /> New report
              </Button>
            </Link>
          </div>
        }
      />

      <Card compact>
        <div className="stack-sm">
          <div className="row-sm row-wrap">
            <div className="row-xs">
              {[
                { value: 'all', label: 'All' },
                { value: 'lost', label: 'Lost' },
                { value: 'found', label: 'Found' }
              ].map(opt => (
                <Button
                  key={opt.value}
                  size="sm"
                  variant={type === opt.value ? 'primary' : 'secondary'}
                  onClick={() => {
                    setType(opt.value);
                    setPage(1);
                  }}
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            <div style={{ flex: 1, minWidth: 200 }}>
              <Input
                placeholder="Search title, description, brand…"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="row-xs">
              <Button
                variant={layout === 'grid' ? 'primary' : 'secondary'}
                size="sm"
                aria-label="Grid view"
                onClick={() => setLayout('grid')}
              >
                <LayoutGrid size={16} />
              </Button>
              <Button
                variant={layout === 'list' ? 'primary' : 'secondary'}
                size="sm"
                aria-label="List view"
                onClick={() => setLayout('list')}
              >
                <List size={16} />
              </Button>
            </div>
          </div>

          <div className="row-xs row-wrap" style={{ paddingTop: 'var(--space-1)' }}>
            {['all', ...categories].map(cat => (
              <button
                key={cat}
                type="button"
                className={`pill-chip ${category === cat ? 'pill-chip--active' : ''}`}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
              >
                {cat === 'all' ? 'All categories' : cat}
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gap: 'var(--space-2)',
              gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
              alignItems: 'end'
            }}
          >
            <Select
              label="Color"
              value={color}
              onChange={e => {
                setColor(e.target.value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'All colors' }, ...colors.map(c => ({ value: c, label: c }))]}
            />
            <Select
              label="Campus zone"
              value={zone}
              onChange={e => {
                setZone(e.target.value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'All zones' }, ...zones.map(z => ({ value: z, label: z }))]}
            />
            <Select
              label="Status"
              value={status}
              onChange={e => {
                setStatus(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All active' },
                { value: 'open', label: 'Open only' },
                { value: 'claimed', label: 'Claimed' },
                { value: 'returned', label: 'Returned' }
              ]}
            />
            <Input
              label="From date"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={e => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
            <Input
              label="To date"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={e => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Sort by"
              value={sort}
              onChange={e => setSort(e.target.value)}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'nearest_date', label: 'Most recent event' }
              ]}
            />
          </div>

          {activeFilters.length > 0 && (
            <div className="row-xs row-wrap">
              {activeFilters.map(f => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.clear}
                  className="ui-badge ui-badge--primary"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  {f.label} <X size={12} />
                </button>
              ))}
              <Button variant="ghost" size="sm" onClick={clearAll}>
                Clear all
              </Button>
              {canSaveAlert && (
                <Button variant="secondary" size="sm" onClick={handleSaveAlert}>
                  <BellRing size={14} /> Save alert
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      {isLoading && (
        <div className="grid-responsive">
          {[1, 2, 3, 4, 5, 6].map(n => (
            <Card key={n} compact>
              <div className="stack-sm">
                <Skeleton height={150} />
                <Skeleton height={20} width="70%" />
                <Skeleton height={14} width="50%" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {isError && (
        <Card>
          <p className="text-sm" style={{ color: 'var(--color-danger)' }}>
            {error?.message || 'Could not load reports.'}
          </p>
        </Card>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          title="No reports match those filters"
          description="Try widening your search or post a new report."
          action={
            <Link to="/app/report">
              <Button>Report it instead</Button>
            </Link>
          }
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <>
          <div className={layout === 'grid' ? 'grid-responsive' : 'stack-sm'}>
            {items.map(item => (
              <ItemCard key={item._id} item={item} layout={layout} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
