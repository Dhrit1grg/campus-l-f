export function Logo({ size = 'md', showCampus = true }) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 34;
  const fontSize = size === 'sm' ? '1.05rem' : size === 'lg' ? '1.45rem' : '1.2rem';

  return (
    <span
      className="row-sm"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        fontFamily: 'var(--font-display)',
        fontSize,
        letterSpacing: '-0.02em',
        lineHeight: 1
      }}
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M5 11a6 6 0 0 1 6-6h15.2a4 4 0 0 1 2.83 1.17l5.8 5.8A4 4 0 0 1 36 14.8V29a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6V11Z"
          fill="var(--brand)"
        />
        <circle cx="27.5" cy="12.5" r="2.75" fill="#1C1B18" />
        <path
          d="M13 15h8.5M13 20.5h6M13 26v-11"
          stroke="#1C1B18"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      <span>
        <strong style={{ fontWeight: 700 }}>Findly</strong>
        {showCampus && (
          <span style={{ fontWeight: 400, opacity: 0.72, marginLeft: '5px' }}>Campus</span>
        )}
      </span>
    </span>
  );
}
