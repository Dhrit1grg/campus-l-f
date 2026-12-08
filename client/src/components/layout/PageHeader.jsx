export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="row-between row-wrap" style={{ marginBottom: 'var(--space-6)' }}>
      <div className="stack-xs">
        {eyebrow && (
          <span
            className="text-xs"
            style={{ fontWeight: 700, letterSpacing: '0.06em', color: 'var(--color-primary)' }}
          >
            {eyebrow}
          </span>
        )}
        <h1>{title}</h1>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="row-sm">{actions}</div>}
    </div>
  );
}
