import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Moon, Search, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { Badge, Button, Card } from '../components/ui/index.js';

const steps = [
  {
    icon: Search,
    title: '1. Report in under 60 seconds',
    description: 'Share what you lost or found, the campus zone, date window, and optional photos.'
  },
  {
    icon: Sparkles,
    title: '2. Automatic smart matching',
    description: 'Findly compares category, colour, campus-zone distance, dates, and description clues.'
  },
  {
    icon: ShieldCheck,
    title: '3. Safe proof & handover',
    description:
      'Verify ownership with hidden details, get a 6-digit handover code, or use the security desk.'
  }
];

const previewFound = [
  { title: 'Black HP laptop backpack', zone: 'Academic Block', category: 'Bag', time: 'Today' },
  {
    title: 'White wireless earbuds case',
    zone: 'Library',
    category: 'Electronics',
    time: 'Yesterday'
  },
  { title: 'Blue student card holder', zone: 'Admin Block', category: 'ID / Cards', time: '2d ago' }
];

export default function LandingPage() {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'var(--color-surface-glass)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--color-border)'
        }}
      >
        <div
          className="container-max row-between"
          style={{ padding: 'var(--space-3) var(--space-6)' }}
        >
          <Link to="/" className="row-sm" style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'linear-gradient(135deg, var(--color-primary), #6366f1)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center'
              }}
            >
              F
            </span>
            <span>Findly Campus</span>
          </Link>
          <div className="row-sm">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <Link to="/login">
              <Button variant="ghost">Sign in</Button>
            </Link>
            <Link to="/register">
              <Button>Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container-max stack-lg" style={{ padding: 'var(--space-8) var(--space-6)' }}>
        <section
          className="ui-card"
          style={{
            background: 'linear-gradient(135deg, #4F46E5 0%, #3730A3 60%, #1E1B4B 100%)',
            color: '#fff',
            border: 'none',
            padding: 'clamp(28px, 5vw, 56px)'
          }}
        >
          <div className="stack-md" style={{ maxWidth: 660 }}>
            <div>
              <Badge variant="neutral">CAMPUS LOST & FOUND</Badge>
            </div>
            <h1 style={{ color: '#fff', fontSize: 'clamp(1.85rem, 4vw, 2.75rem)', lineHeight: 1.12 }}>
              Turn lost-item reports into ranked, verified returns.
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: 'var(--text-lg)' }}>
              One calm, trusted place for students, staff, and the campus security desk to reunite
              lost belongings with their owners.
            </p>
            <div className="row-sm row-wrap" style={{ marginTop: 'var(--space-2)' }}>
              <Link to="/register">
                <Button variant="secondary" size="lg">
                  Report an item <ArrowRight size={16} />
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="lg"
                  style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
                >
                  Sign in to campus account
                </Button>
              </Link>
            </div>
            <div className="row-md row-wrap text-sm" style={{ color: 'rgba(255,255,255,0.88)' }}>
              <span className="row-xs">
                <CheckCircle2 size={16} /> Proof-of-ownership checks
              </span>
              <span className="row-xs">
                <CheckCircle2 size={16} /> Security desk custody
              </span>
              <span className="row-xs">
                <CheckCircle2 size={16} /> Instant match alerts
              </span>
            </div>
          </div>
        </section>

        <section className="stack-md">
          <h2>How Findly works</h2>
          <div className="grid-responsive">
            {steps.map(step => {
              const Icon = step.icon;
              return (
                <Card key={step.title}>
                  <div className="stack-sm">
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: 'var(--color-primary-soft)',
                        color: 'var(--color-primary)',
                        display: 'grid',
                        placeItems: 'center'
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <h3>{step.title}</h3>
                    <p className="text-sm text-muted">{step.description}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="stack-md">
          <div className="row-between row-wrap">
            <h2>Recently found on campus</h2>
            <Link
              to="/login"
              className="text-sm"
              style={{ color: 'var(--color-primary)', fontWeight: 600 }}
            >
              Sign in to browse all →
            </Link>
          </div>
          <div className="grid-responsive">
            {previewFound.map(item => (
              <Card key={item.title} compact interactive>
                <div className="stack-xs">
                  <div className="row-between">
                    <Badge variant="found">Found</Badge>
                    <span className="text-xs text-subtle">{item.time}</span>
                  </div>
                  <strong>{item.title}</strong>
                  <span className="text-sm text-muted">
                    {item.category} · {item.zone}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
