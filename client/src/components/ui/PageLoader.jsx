import { Logo } from './Logo.jsx';

export function PageLoader({ label = 'Loading Findly Campus…', fullScreen = false }) {
  return (
    <div
      className={`ui-page-loader ${fullScreen ? 'ui-page-loader--full' : ''}`.trim()}
      role="status"
      aria-live="polite"
    >
      <div className="ui-page-loader__card">
        <Logo size="md" showCampus />
        <div className="ui-loader-bar" aria-hidden="true">
          <div className="ui-loader-bar__fill" />
        </div>
        <div className="row-xs text-sm text-muted">
          <span className="ui-loader-spinner" aria-hidden="true" />
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}

export function TopProgressBar({ active }) {
  if (!active) return null;
  return (
    <div className="ui-top-progress" aria-hidden="true">
      <div className="ui-top-progress__bar" />
    </div>
  );
}

export function InlineLoader({ label = 'Updating…' }) {
  return (
    <span className="ui-inline-loader" role="status" aria-live="polite">
      <span className="ui-loader-spinner" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
