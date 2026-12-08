import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, List, Plus, X } from 'lucide-react';
import { itemsApi, metaApi } from '../api/items.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Select,
  Skeleton
} from '../components/ui/index.js';

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [type, setType] = useState(params.get('type') || 'all');
  const [category, setCategory] = useState(params.get('category') || 'all');
  const [color, setColor] = useState(params.get('color') || 'all');
  const [zone, setZone] = useState(params.get('zone') || 'all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [layout, setLayout] = useState('grid');

  const debouncedSearch = useDebounce(search, 300);

  const { data: meta } = useQuery({ queryKey: ['meta'], queryFn: metaApi.get });
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['items', { type, category, color, zone, sort, page, search: debouncedSearch }],
    queryFn: () =>
      itemsApi.list({ type, category, color, zone, sort, page, pageSize: 12, search: debouncedSearch })
  });

  const items = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / 12));

  const zones = meta?.zones?.map(z => z.name) || [];
  const categories = meta?.categories?.map(c => c.name) || [];
  const colors = meta?.colors || [];

  function clearAll() {
    setSearch('');
    setType('all');
    setCategory('all');
    setColor('all');
    setZone('all');
    setPage(1);
    setParams({});
  }

  const activeFilters = [
    type !== 'all' && { key: 'type', label: `Type: ${type}`, clear: () => setType('all') },
    category !== 'all' && {
      key: 'category',
      label: category,
      clear: () => setCategory('all')
    },
    color !== 'all' && { key: 'color', label: color, clear: () => setColor('all') },
    zone !== 'all' && { key: 'zone', label: zone, clear: () => setZone('all') },
    debouncedSearch && {
      key: 'search',
      label: `"${debouncedSearch}"`,
      clear: () => setSearch('')
    }
  ].filter(Boolean);

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CAMPUS REPORTS"
        title="Browse active reports"
        description={`${total} active ${total === 1 ? 'report' : 'reports'} across campus`}
        actions={
          <Link to="/app/report">
            <Button>
              <Plus size={16} /> New report
            </Button>
          </Link>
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

          <div
            style={{
              display: 'grid',
              gap: 'var(--space-2)',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))'
            }}
          >
            <Select
              value={category}
              onChange={e => {
                setCategory(e.target.value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'All categories' }, ...categories.map(c => ({ value: c, label: c }))]}
            />
            <Select
              value={color}
              onChange={e => {
                setColor(e.target.value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'All colors' }, ...colors.map(c => ({ value: c, label: c }))]}
            />
            <Select
              value={zone}
              onChange={e => {
                setZone(e.target.value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'All zones' }, ...zones.map(z => ({ value: z, label: z }))]}
            />
            <Select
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
