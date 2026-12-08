import { Inbox } from 'lucide-react';

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="ui-empty">
      <div className="ui-empty__icon" aria-hidden="true">
        {icon || <Inbox size={22} />}
      </div>
      <div className="stack-xs">
        <h3>{title}</h3>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
