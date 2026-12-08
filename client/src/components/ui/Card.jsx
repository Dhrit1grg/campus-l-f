export function Card({ children, compact = false, interactive = false, className = '', ...props }) {
  return (
    <div
      className={`ui-card ${compact ? 'ui-card--compact' : ''} ${interactive ? 'ui-card--interactive' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
