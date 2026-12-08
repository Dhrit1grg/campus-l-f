import { Link } from 'react-router-dom';
import { Button, Card } from '../components/ui/index.js';

export default function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: '70vh',
        display: 'grid',
        placeItems: 'center',
        padding: 'var(--space-4)'
      }}
    >
      <Card style={{ maxWidth: 460, width: '100%', textAlign: 'center' }}>
        <div className="stack-md" style={{ alignItems: 'center' }}>
          <span className="ui-badge ui-badge--primary">404</span>
          <h1>Page not found</h1>
          <p className="text-sm text-muted">
            We couldn’t find that page. It may have moved or the link might be outdated.
          </p>
          <Link to="/">
            <Button>Back to Findly</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
