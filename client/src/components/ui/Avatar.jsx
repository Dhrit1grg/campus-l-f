export function Avatar({ name = '?', src, size = 'md' }) {
  const initial = String(name || '?')
    .trim()
    .slice(0, 1)
    .toUpperCase();

  return (
    <span className={`ui-avatar ui-avatar--${size}`} aria-label={name}>
      {src ? <img src={src} alt={name} /> : initial}
    </span>
  );
}
