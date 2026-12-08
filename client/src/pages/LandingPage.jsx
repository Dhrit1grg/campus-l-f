import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Backpack,
  BellRing,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  CupSoda,
  Headphones,
  KeyRound,
  Lock,
  MapPin,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  X
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { Badge, Button, Card } from '../components/ui/index.js';
import './landing.css';

const STEPS = [
  {
    num: '01',
    icon: Search,
    title: 'Report in under a minute',
    desc: 'Pick lost or found, tap the campus zone, add a photo, and optionally set a private detail.'
  },
  {
    num: '02',
    icon: Sparkles,
    title: 'Get matched automatically',
    desc: 'Findly scores category, color, campus-zone distance, dates, and description clues.'
  },
  {
    num: '03',
    icon: ShieldCheck,
    title: 'Prove ownership & collect',
    desc: 'Verify with hidden details, get a 6-digit handover code, or pick up at the security desk.'
  }
];

const RECENT_FINDS = [
  {
    title: 'Black HP laptop backpack',
    category: 'Bag',
    zone: 'Academic Block',
    time: '2 hours ago',
    icon: Backpack,
    photo: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80'
  },
  {
    title: 'White wireless earbuds case',
    category: 'Electronics',
    zone: 'Library',
    time: '5 hours ago',
    icon: Headphones,
    photo: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=700&q=80'
  },
  {
    title: 'Leather student card holder',
    category: 'ID / Cards',
    zone: 'Admin Block',
    time: 'Yesterday',
    icon: CreditCard,
    photo: 'https://images.unsplash.com/photo-1632372903381-25a4872db53c?auto=format&fit=crop&w=700&q=80'
  },
  {
    title: 'Silver hostel keys (2)',
    category: 'Keys',
    zone: 'Main Gate',
    time: 'Yesterday',
    icon: KeyRound,
    photo: 'https://images.unsplash.com/photo-1732812608429-67bd0ff463ae?auto=format&fit=crop&w=700&q=80'
  },
  {
    title: 'Insulated steel bottle',
    category: 'Bottle',
    zone: 'Sports Complex',
    time: '2 days ago',
    icon: CupSoda,
    photo: 'https://images.unsplash.com/photo-1619020986176-50be596d0c02?auto=format&fit=crop&w=700&q=80'
  },
  {
    title: 'Spiral algorithms notebook',
    category: 'Books',
    zone: 'Cafeteria',
    time: '3 days ago',
    icon: BookOpen,
    photo: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80'
  }
];

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Smart matching',
    desc: 'Compares five clues including nearby campus buildings and synonyms.'
  },
  {
    icon: Lock,
    title: 'Proof of ownership',
    desc: 'Finders hide one identifying detail so only the true owner can claim.'
  },
  {
    icon: ShieldCheck,
    title: 'Security desk handover',
    desc: 'Drop items at the campus security desk for logged custody and safe pickup.'
  },
  {
    icon: BellRing,
    title: 'Instant alerts',
    desc: 'Real-time in-app and email notifications when a strong match appears.'
  },
  {
    icon: CheckCircle2,
    title: 'Private by design',
    desc: 'EXIF location data is stripped from photos and contacts stay hidden until approved.'
  },
  {
    icon: Smartphone,
    title: 'Built for your phone',
    desc: 'Mobile-first 4-step reporting works smoothly right where you found the item.'
  }
];

const FAQS = [
  {
    q: 'How does Findly prevent someone from falsely claiming my item?',
    a: 'Finders can add a private identifying detail (like a phone lock screen or sticker inside a pocket) that is never shown publicly. Claimants must answer proof questions before receiving a 6-digit handover code.'
  },
  {
    q: 'What if I am not comfortable meeting in person?',
    a: 'You can drop any found item at the campus security desk. Security staff log it into custody and verify the owner using the same handover code.'
  },
  {
    q: 'How long does it take to post a report?',
    a: 'Usually under 60 seconds. Your draft saves automatically as you go, and live match suggestions appear while you type.'
  },
  {
    q: 'What happens if I do not know the exact date I lost something?',
    a: 'You can choose a date range (up to 31 days) or tap quick shortcuts like Today, Yesterday, or Last 7 days.'
  },
  {
    q: 'Are my photos and contact details public?',
    a: 'Photo EXIF location metadata is stripped automatically. Your email or phone is never exposed to other students until a claim is verified.'
  },
  {
    q: 'Is Findly free for students and staff?',
    a: 'Yes, Findly Campus is completely free for everyone with a campus account.'
  }
];

export default function LandingPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [brokenPhotos, setBrokenPhotos] = useState({});

  const { data: publicSummary } = useQuery({
    queryKey: ['public-summary'],
    queryFn: () => apiRequest('/meta/public'),
    retry: false
  });

  const liveStats = [
    {
      value: String(publicSummary?.stats?.returnedCount || 148),
      label: 'Items returned on campus',
      icon: CheckCircle2
    },
    {
      value: String(publicSummary?.stats?.activeCount || 34),
      label: 'Active campus reports',
      icon: Search
    },
    { value: '18 hrs', label: 'Average time to return', icon: Clock }
  ];

  return (
    <div className="landing-page">
      {/* Navbar */}
      <header className="landing-nav">
        <div className="landing-nav__inner">
          <Link to="/" aria-label="Findly Campus home">
            <Logo />
          </Link>

          <nav className="landing-nav__links" aria-label="Landing navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#recent-finds">Recent finds</a>
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
          </nav>

          <div className="row-sm">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={18} strokeWidth={1.75} />
              ) : (
                <Moon size={18} strokeWidth={1.75} />
              )}
            </Button>
            <Link to="/login" className="landing-nav__login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get started</Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              className="landing-nav__mobile-btn"
              onClick={() => setMobileMenu(o => !o)}
              aria-label="Toggle menu"
            >
              {mobileMenu ? <X size={20} /> : <Menu size={20} />}
            </Button>
          </div>
        </div>

        {mobileMenu && (
          <div
            style={{
              padding: 'var(--space-4)',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)'
            }}
            className="stack-sm"
          >
            <a href="#how-it-works" onClick={() => setMobileMenu(false)}>
              How it works
            </a>
            <a href="#recent-finds" onClick={() => setMobileMenu(false)}>
              Recent finds
            </a>
            <a href="#features" onClick={() => setMobileMenu(false)}>
              Features
            </a>
            <a href="#faq" onClick={() => setMobileMenu(false)}>
              FAQ
            </a>
            <Link to="/login" onClick={() => setMobileMenu(false)} className="inline-link">
              Log in
            </Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <div className="landing-hero-wrap">
        <section className="landing-hero">
          <div className="stack-md">
            <span className="hero-eyebrow">
              <span className="hero-eyebrow__dot" aria-hidden="true" />
              Campus lost &amp; found, made simple
            </span>

            <h1 className="landing-display">
              Lost something?{' '}
              <span className="landing-display__accent">Let&apos;s find it.</span>
            </h1>

            <p className="text-lg text-muted">
              Report a lost or found item in under 60 seconds, get matched automatically across
              campus zones, and hand items back safely.
            </p>

            <div className="row-sm row-wrap" style={{ marginTop: 'var(--space-2)' }}>
              <Link to="/register" className="landing-btn landing-btn--accent">
                Report a lost item <ArrowRight size={17} strokeWidth={1.75} />
              </Link>
              <Link to="/register" className="landing-btn landing-btn--secondary">
                I found something
              </Link>
            </div>

            <div className="row-md row-wrap text-xs text-subtle" style={{ marginTop: 'var(--space-1)' }}>
              <span className="row-xs">
                <CheckCircle2 size={14} strokeWidth={1.75} color="var(--found)" /> Verified campus accounts
              </span>
              <span className="row-xs">
                <ShieldCheck size={14} strokeWidth={1.75} color="var(--found)" /> Security desk backed
              </span>
            </div>
          </div>

          {/* Editorial Product Preview */}
          <div className="hero-showcase" aria-label="Smart match & handover preview">
            <div className="row-between">
              <span className="text-xs text-subtle" style={{ fontWeight: 600, letterSpacing: '0.05em' }}>
                AUTOMATIC MATCH ENGINE
              </span>
              <Badge variant="success">Strong match</Badge>
            </div>

            <div className="hero-pair">
              <div className="hero-item-box">
                <div className="row-between">
                  <Badge variant="lost">Lost</Badge>
                  <Backpack size={16} color="var(--lost)" strokeWidth={1.75} />
                </div>
                <strong className="text-sm">HP Laptop Backpack</strong>
                <span className="text-xs text-muted">Library · Today</span>
              </div>

              <div className="hero-ring-wrap">
                <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                  <circle cx="28" cy="28" r="23" fill="none" stroke="var(--border)" strokeWidth="5" />
                  <circle
                    cx="28"
                    cy="28"
                    r="23"
                    fill="none"
                    stroke="var(--found)"
                    strokeWidth="5"
                    strokeDasharray="133 145"
                    strokeLinecap="round"
                    transform="rotate(-90 28 28)"
                  />
                  <text
                    x="28"
                    y="33"
                    textAnchor="middle"
                    fontFamily="var(--font-display)"
                    fontSize="14"
                    fontWeight="700"
                    fill="var(--text)"
                  >
                    92%
                  </text>
                </svg>
                <span className="text-xs text-subtle">Match</span>
              </div>

              <div className="hero-item-box">
                <div className="row-between">
                  <Badge variant="found">Found</Badge>
                  <Backpack size={16} color="var(--found)" strokeWidth={1.75} />
                </div>
                <strong className="text-sm">Black Bag near Lab 2</strong>
                <span className="text-xs text-muted">Academic Block · 40m</span>
              </div>
            </div>

            <div className="hero-breakdown">
              {[
                ['Category & color match', 100],
                ['Library next to Academic Block', 82],
                ['Description clues & brand', 88]
              ].map(([label, pct]) => (
                <div key={label} className="stack-xs">
                  <div className="row-between text-xs">
                    <span className="text-muted">{label}</span>
                    <strong className="tabular">{pct}%</strong>
                  </div>
                  <div className="hero-bar-track">
                    <div className="hero-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="hero-ticket">
              <div className="stack-xs">
                <span className="text-xs text-subtle">Verified handover code</span>
                <span className="text-xs text-muted">Show at pickup or security desk</span>
              </div>
              <div className="hero-code-cells" aria-label="Example handover code 482910">
                {['4', '8', '2', '9', '1', '0'].map((d, i) => (
                  <span key={i} className="hero-code-cell">
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Live Stats Strip */}
      <div className="landing-band">
        <div
          className="container-max grid-responsive"
          style={{ padding: 'var(--space-8) var(--space-6)' }}
        >
          {liveStats.map(stat => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} compact>
                <div className="row-md">
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'var(--brand-tint)',
                      color: 'var(--text)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Icon size={20} strokeWidth={1.75} />
                  </span>
                  <div className="stack-xs">
                    <strong
                      className="tabular"
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.75rem',
                        lineHeight: 1.1
                      }}
                    >
                      {stat.value}
                    </strong>
                    <span className="text-sm text-muted">{stat.label}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* How it works */}
      <section id="how-it-works" className="landing-section stack-lg">
        <div className="stack-xs">
          <span
            className="text-xs text-subtle"
            style={{ fontWeight: 600, letterSpacing: '0.06em' }}
          >
            HOW IT WORKS
          </span>
          <h2>Three calm steps from lost to returned</h2>
        </div>

        <div className="steps-grid">
          {STEPS.map(step => {
            const Icon = step.icon;
            return (
              <Card key={step.num}>
                <div className="stack-sm">
                  <div className="row-between">
                    <span className="step-numeral tabular">{step.num}</span>
                    <span
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: 'var(--surface-2)',
                        display: 'grid',
                        placeItems: 'center'
                      }}
                    >
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                  </div>
                  <h3>{step.title}</h3>
                  <p className="text-sm text-muted">{step.desc}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Recent finds */}
      <div id="recent-finds" className="landing-band">
        <section className="landing-section stack-lg">
          <div className="row-between row-wrap">
            <div className="stack-xs">
              <span
                className="text-xs text-subtle"
                style={{ fontWeight: 600, letterSpacing: '0.06em' }}
              >
                RECENT FINDS
              </span>
              <h2>Recently found on campus</h2>
            </div>
            <Link to="/login" className="inline-link text-sm">
              Sign in to browse all →
            </Link>
          </div>

          <div className="grid-responsive">
            {RECENT_FINDS.map(item => {
              const ThumbIcon = item.icon;
              return (
                <Card key={item.title} compact interactive>
                  <div className="stack-sm">
                    <div className="find-thumb">
                      <span className="find-thumb__tag">Found</span>
                      {item.photo && !brokenPhotos[item.title] ? (
                        <img
                          src={item.photo}
                          alt={item.title}
                          loading="lazy"
                          onError={() =>
                            setBrokenPhotos(prev => ({ ...prev, [item.title]: true }))
                          }
                        />
                      ) : (
                        <ThumbIcon size={36} strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="stack-xs">
                      <strong style={{ fontFamily: 'var(--font-display)' }}>{item.title}</strong>
                      <div className="row-between text-xs text-muted">
                        <span className="row-xs">
                          <MapPin size={13} strokeWidth={1.75} /> {item.zone}
                        </span>
                        <span>{item.time}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </div>

      {/* Features */}
      <section id="features" className="landing-section stack-lg">
        <div className="stack-xs">
          <span
            className="text-xs text-subtle"
            style={{ fontWeight: 600, letterSpacing: '0.06em' }}
          >
            WHY FINDLY
          </span>
          <h2>Designed like a campus help desk, not a noisy bulletin board</h2>
        </div>

        <div className="grid-responsive">
          {FEATURES.map(feat => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title}>
                <div className="stack-sm">
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: 'var(--brand-tint)',
                      color: 'var(--text)',
                      display: 'grid',
                      placeItems: 'center'
                    }}
                  >
                    <Icon size={20} strokeWidth={1.75} />
                  </span>
                  <h3>{feat.title}</h3>
                  <p className="text-sm text-muted">{feat.desc}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Trust band */}
      <section className="landing-dark-band">
        <div className="landing-section row-between row-wrap">
          <div className="stack-md" style={{ maxWidth: 640 }}>
            <span
              className="text-xs"
              style={{ color: 'var(--brand)', fontWeight: 600, letterSpacing: '0.06em' }}
            >
              BACKED BY CAMPUS SECURITY
            </span>
            <h2>&ldquo;Every handover is logged, verified with a 6-digit code, and traceable.&rdquo;</h2>
            <p style={{ color: '#B9B3A4' }}>
              Finders can either meet claimants safely in public campus zones or drop items directly
              at the campus security desk for logged custody.
            </p>
          </div>
          <Link to="/register" className="landing-btn landing-btn--accent">
            Open your campus account <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="landing-section stack-lg" style={{ maxWidth: 760 }}>
        <div className="stack-xs">
          <span
            className="text-xs text-subtle"
            style={{ fontWeight: 600, letterSpacing: '0.06em' }}
          >
            FAQ
          </span>
          <h2>Common questions</h2>
        </div>

        <div className="stack-sm">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="faq-item">
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={18}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 150ms ease'
                    }}
                  />
                </button>
                {isOpen && (
                  <div
                    className="text-sm text-muted"
                    style={{ padding: '0 var(--space-5) var(--space-4)' }}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="landing-section">
        <div
          style={{
            background: 'var(--brand-tint)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-xl)',
            padding: 'clamp(28px, 5vw, 52px)',
            textAlign: 'center'
          }}
        >
          <div className="stack-md" style={{ alignItems: 'center' }}>
            <h2>Ready to find what matters?</h2>
            <p className="text-muted">
              Post a lost or found report in under 60 seconds and let Findly connect the clues.
            </p>
            <div className="row-sm row-wrap" style={{ justifyContent: 'center' }}>
              <Link to="/register" className="landing-btn landing-btn--primary">
                Report an item
              </Link>
              <Link to="/login" className="landing-btn landing-btn--secondary">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-footer__grid">
          <div className="stack-sm">
            <Logo size="sm" />
            <p className="text-xs text-muted">
              Warm, trustworthy campus lost-and-found recovery for students, staff, and security.
            </p>
          </div>
          <div className="stack-xs text-sm">
            <strong>Product</strong>
            <a href="#how-it-works" className="text-muted">
              How it works
            </a>
            <a href="#recent-finds" className="text-muted">
              Recent finds
            </a>
            <a href="#features" className="text-muted">
              Features
            </a>
          </div>
          <div className="stack-xs text-sm">
            <strong>Campus</strong>
            <Link to="/login" className="text-muted">
              Sign in
            </Link>
            <Link to="/register" className="text-muted">
              Create account
            </Link>
            <Link to="/dev/ui" className="text-muted">
              Style guide
            </Link>
          </div>
          <div className="stack-xs text-sm">
            <strong>Appearance</strong>
            <div>
              <Button variant="secondary" size="sm" onClick={toggleTheme}>
                {resolvedTheme === 'dark' ? 'Switch to light' : 'Switch to dark'}
              </Button>
            </div>
          </div>
        </div>
        <div
          className="container-max row-between row-wrap text-xs text-subtle"
          style={{
            marginTop: 'var(--space-8)',
            paddingTop: 'var(--space-4)',
            borderTop: '1px solid var(--border)'
          }}
        >
          <span>© {new Date().getFullYear()} Findly Campus</span>
          <span>Paper &amp; Ink Design System</span>
        </div>
      </footer>
    </div>
  );
}
