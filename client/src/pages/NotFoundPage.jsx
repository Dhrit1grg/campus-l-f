import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home, Map, Plus, Search, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card } from '../components/ui/index.js';
import { Logo } from '../components/ui/Logo.jsx';

export default function NotFoundPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const homePath = user ? '/app' : '/';
  const browsePath = user ? '/app/browse' : '/login';

  return (
    <div
      style={{
        minHeight: user ? '72vh' : '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 'var(--space-6) var(--space-4)'
      }}
    >
      <div className="stack-lg" style={{ maxWidth: 520, width: '100%', alignItems: 'center' }}>
        {!user && (
          <Link to="/" aria-label="Findly Campus home">
            <Logo size="md" showCampus />
          </Link>
        )}

        <Card style={{ width: '100%', textAlign: 'center' }}>
          <div className="stack-md" style={{ alignItems: 'center', padding: 'var(--space-2) 0' }}>
            <div
              style={{
                width: 88,
                height: 88,
                borderRadius: '50%',
                background: 'var(--brand-tint)',
                border: '1px solid var(--border)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--brand)'
              }}
              aria-hidden="true"
            >
              <Compass size={40} strokeWidth={1.6} />
            </div>

            <div className="stack-xs" style={{ alignItems: 'center' }}>
              <span
                className="tabular"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2.5rem, 6vw, 3.5rem)',
                  fontWeight: 800,
                  lineHeight: 1,
                  letterSpacing: '-0.03em',
                  color: 'var(--text)'
                }}
              >
                404
              </span>
              <h1 style={{ fontSize: 'var(--text-xl)' }}>This page went missing</h1>
              <p className="text-sm text-muted" style={{ maxWidth: 400 }}>
                We checked every campus zone, but the link you followed doesn’t exist or may have
                been moved.
              </p>
            </div>

            <div className="row-sm row-wrap" style={{ justifyContent: 'center' }}>
              <Button variant="secondary" onClick={() => navigate(-1)}>
                <ArrowLeft size={16} /> Go back
              </Button>
              <Link to={homePath}>
                <Button>
                  <Home size={16} /> {user ? 'Dashboard' : 'Back to Findly'}
                </Button>
              </Link>
              <Link to={browsePath}>
                <Button variant="accent">
                  <Search size={16} /> {user ? 'Browse items' : 'Sign in'}
                </Button>
              </Link>
            </div>

            {user && (
              <div
                className="row-md row-wrap text-xs text-muted"
                style={{
                  justifyContent: 'center',
                  paddingTop: 'var(--space-3)',
                  borderTop: '1px solid var(--border)',
                  width: '100%'
                }}
              >
                <Link to="/app/report" className="inline-link row-xs">
                  <Plus size={13} /> Report an item
                </Link>
                <Link to="/app/map" className="inline-link row-xs">
                  <Map size={13} /> Campus map
                </Link>
                <Link to="/app/matches" className="inline-link row-xs">
                  <Sparkles size={13} /> Smart matches
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
