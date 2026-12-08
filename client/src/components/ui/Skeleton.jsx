export function Skeleton({ width = '100%', height = 16, radius, className = '' }) {
  return (
    <div
      className={`ui-skeleton ${className}`.trim()}
      aria-hidden="true"
      style={{
        width,
        height,
        ...(radius ? { borderRadius: radius } : {})
      }}
    />
  );
}
