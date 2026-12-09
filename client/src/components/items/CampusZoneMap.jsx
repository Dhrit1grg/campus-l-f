const ZONE_NODES = [
  { name: 'Main Gate', x: 110, y: 210 },
  { name: 'Parking', x: 110, y: 75 },
  { name: 'Admin Block', x: 245, y: 145 },
  { name: 'Academic Block', x: 390, y: 145 },
  { name: 'Library', x: 390, y: 55 },
  { name: 'Cafeteria', x: 525, y: 95 },
  { name: 'Sports Complex', x: 555, y: 215 },
  { name: 'Hostel A', x: 690, y: 155 },
  { name: 'Hostel B', x: 690, y: 245 }
];

const ZONE_EDGES = [
  ['Main Gate', 'Admin Block'],
  ['Main Gate', 'Parking'],
  ['Admin Block', 'Parking'],
  ['Admin Block', 'Academic Block'],
  ['Academic Block', 'Library'],
  ['Academic Block', 'Cafeteria'],
  ['Academic Block', 'Sports Complex'],
  ['Library', 'Cafeteria'],
  ['Cafeteria', 'Sports Complex'],
  ['Sports Complex', 'Hostel A'],
  ['Sports Complex', 'Hostel B'],
  ['Hostel A', 'Hostel B']
];

const NODE_MAP = Object.fromEntries(ZONE_NODES.map(n => [n.name, n]));

export function CampusZoneMap({ selectedZone, onSelectZone, counts = {}, showHotspots = false }) {
  const maxCount = Math.max(1, ...Object.values(counts));
  return (
    <div
      style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--space-3)',
        overflowX: 'auto'
      }}
    >
      <svg
        viewBox="0 0 800 295"
        role="img"
        aria-label="Interactive campus zone map"
        style={{ width: '100%', minWidth: 520, height: 'auto', display: 'block' }}
      >
        {/* Subtle campus paths */}
        {ZONE_EDGES.map(([from, to]) => {
          const a = NODE_MAP[from];
          const b = NODE_MAP[to];
          if (!a || !b) return null;
          return (
            <line
              key={`${from}-${to}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="var(--border-strong)"
              strokeWidth="2.5"
              strokeDasharray="5 5"
            />
          );
        })}

        {/* Zone nodes */}
        {ZONE_NODES.map(node => {
          const active = selectedZone === node.name;
          const count = counts[node.name];
          const ratio = count ? count / maxCount : 0;
          const hotFill = showHotspots && !active && count > 0
            ? ratio >= 0.65
              ? 'var(--lost-tint)'
              : 'var(--brand-tint)'
            : 'var(--surface)';
          const hotStroke = showHotspots && !active && count > 0
            ? ratio >= 0.65
              ? 'var(--lost)'
              : 'var(--brand)'
            : 'var(--border-strong)';
          return (
            <g
              key={node.name}
              role="button"
              tabIndex={0}
              aria-label={`Select ${node.name}`}
              aria-pressed={active}
              onClick={() => onSelectZone?.(node.name)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectZone?.(node.name);
                }
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={node.x - 62}
                y={node.y - 24}
                width="124"
                height="48"
                rx="12"
                fill={active ? 'var(--brand)' : hotFill}
                stroke={active ? 'var(--ink)' : hotStroke}
                strokeWidth={active ? '2.2' : showHotspots && count > 0 ? '1.8' : '1.2'}
              />
              <text
                x={node.x}
                y={count !== undefined ? node.y - 2 : node.y + 4}
                textAnchor="middle"
                fontFamily="var(--font-sans)"
                fontSize="12"
                fontWeight={active ? '700' : '600'}
                fill={active ? '#1C1B18' : 'var(--text)'}
              >
                {node.name}
              </text>
              {count !== undefined && (
                <text
                  x={node.x}
                  y={node.y + 14}
                  textAnchor="middle"
                  fontFamily="var(--font-mono)"
                  fontSize="10"
                  fill={active ? '#1C1B18' : 'var(--text-3)'}
                >
                  {count} {count === 1 ? 'report' : 'reports'}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
