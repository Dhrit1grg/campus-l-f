import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { Button, Card, Input } from '../components/ui/index.js';

function passwordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { segments: 1, label: 'Weak', color: 'var(--lost)' };
  if (score === 2) return { segments: 2, label: 'Fair', color: 'var(--brand)' };
  if (score === 3) return { segments: 3, label: 'Good', color: 'var(--found)' };
  return { segments: 4, label: 'Strong', color: 'var(--found)' };
}

export default function AuthPage({ initialMode = 'login' }) {
  const { signIn } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  const strength = passwordStrength(password);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = mode === 'register' ? { name, email, password } : { email, password };
      await signIn(payload, mode);
      toast.success(
        mode === 'register' ? 'Account created! Check your email to verify.' : 'Welcome back!'
      );
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-split">
      {/* Desktop brand panel */}
      <section
        className="auth-hero"
        style={{
          backgroundImage:
            'radial-gradient(rgba(243, 240, 233, 0.08) 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      >
        <Link to="/" aria-label="Findly Campus home" style={{ color: '#F3F0E9', alignSelf: 'flex-start' }}>
          <Logo />
        </Link>

        <div className="stack-lg" style={{ maxWidth: 440 }}>
          <div className="stack-md">
            <div
              style={{
                width: 40,
                height: 4,
                borderRadius: 999,
                background: 'var(--brand)'
              }}
            />
            <h1>Every lost thing deserves a way home.</h1>
            <p style={{ color: '#B9B3A4', fontSize: '1.05rem', lineHeight: 1.6 }}>
              A calm, verified campus network connecting lost items with their rightful owners
              through smart matching and security desk oversight.
            </p>
          </div>

          <div
            className="stack-md"
            style={{
              padding: 'var(--space-5)',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(243, 240, 233, 0.04)',
              border: '1px solid rgba(243, 240, 233, 0.12)'
            }}
          >
            <div className="row-md">
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(242, 169, 0, 0.14)',
                  color: 'var(--brand)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0
                }}
              >
                <Sparkles size={18} strokeWidth={1.75} />
              </span>
              <div className="stack-xs">
                <strong className="text-sm" style={{ color: '#F3F0E9' }}>
                  Automatic zone matching
                </strong>
                <span className="text-xs" style={{ color: '#B9B3A4' }}>
                  Scores clues across campus buildings and date windows.
                </span>
              </div>
            </div>

            <div className="row-md">
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(76, 195, 143, 0.14)',
                  color: '#4CC38F',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0
                }}
              >
                <Lock size={18} strokeWidth={1.75} />
              </span>
              <div className="stack-xs">
                <strong className="text-sm" style={{ color: '#F3F0E9' }}>
                  Proof-of-ownership checks
                </strong>
                <span className="text-xs" style={{ color: '#B9B3A4' }}>
                  Hidden details ensure items only return to their true owners.
                </span>
              </div>
            </div>

            <div className="row-md">
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(242, 169, 0, 0.14)',
                  color: 'var(--brand)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0
                }}
              >
                <ShieldCheck size={18} strokeWidth={1.75} />
              </span>
              <div className="stack-xs">
                <strong className="text-sm" style={{ color: '#F3F0E9' }}>
                  Logged handover codes
                </strong>
                <span className="text-xs" style={{ color: '#B9B3A4' }}>
                  One-time 6-digit verification at pickup or campus security.
                </span>
              </div>
            </div>
          </div>
        </div>

        <span className="text-xs" style={{ color: '#8A8475' }}>
          Findly Campus · University Lost &amp; Found Registry
        </span>
      </section>

      {/* Form side */}
      <div className="stack-md" style={{ minHeight: '100vh' }}>
        <div className="auth-mobile-header">
          <Link to="/" aria-label="Findly Campus home">
            <Logo size="sm" />
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </Button>
        </div>

        <section className="auth-form-pane" style={{ flex: 1 }}>
          <div className="auth-form-card stack-md">
            <div className="row-between">
              <Link to="/" className="row-xs text-sm text-muted">
                <ArrowLeft size={16} strokeWidth={1.75} /> Back to home
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              >
                {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </Button>
            </div>

            <Card style={{ padding: 'var(--space-8)', boxShadow: 'var(--shadow-2)' }}>
              <div className="stack-lg">
                {/* Mode switcher */}
                <div
                  role="tablist"
                  aria-label="Account mode"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 4,
                    padding: 4,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)'
                  }}
                >
                  {[
                    { key: 'login', label: 'Sign in' },
                    { key: 'register', label: 'Create account' }
                  ].map(tab => {
                    const active = mode === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setMode(tab.key);
                          setError('');
                        }}
                        style={{
                          minHeight: 38,
                          border: 'none',
                          borderRadius: 6,
                          fontWeight: 600,
                          fontSize: 'var(--text-sm)',
                          background: active ? 'var(--surface)' : 'transparent',
                          color: active ? 'var(--text)' : 'var(--text-2)',
                          boxShadow: active ? 'var(--shadow-1)' : 'none',
                          transition: 'all 150ms ease'
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="stack-xs">
                  <h2 style={{ fontSize: '1.625rem' }}>
                    {mode === 'register' ? 'Create your account' : 'Welcome back'}
                  </h2>
                  <p className="text-sm text-muted">
                    {mode === 'register'
                      ? 'Register with your campus email to report and claim items.'
                      : 'Sign in to view your reports, matches, and active claims.'}
                  </p>
                </div>

                {error && (
                  <div className="alert alert--error" role="alert">
                    {error}
                  </div>
                )}

                <form className="stack-md" onSubmit={handleSubmit}>
                  {mode === 'register' && (
                    <Input
                      label="Full name"
                      placeholder="Riya Sharma"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      minLength={2}
                      maxLength={80}
                      autoComplete="name"
                      required
                    />
                  )}

                  <Input
                    label="Campus email"
                    type="email"
                    placeholder="you@campus.edu"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />

                  <div className="stack-xs">
                    <div style={{ position: 'relative' }}>
                      <Input
                        label="Password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="At least 8 characters"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        minLength={8}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        required
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(s => !s)}
                        style={{
                          position: 'absolute',
                          right: 8,
                          top: 32,
                          background: 'none',
                          border: 'none',
                          padding: 8,
                          color: 'var(--text-3)'
                        }}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>

                    {mode === 'register' && password.length > 0 && (
                      <div className="stack-xs" style={{ marginTop: 4 }}>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(4, 1fr)',
                            gap: 4
                          }}
                        >
                          {[1, 2, 3, 4].map(seg => (
                            <span
                              key={seg}
                              style={{
                                height: 4,
                                borderRadius: 999,
                                background:
                                  seg <= strength.segments ? strength.color : 'var(--border)'
                              }}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-muted">
                          Strength: <strong>{strength.label}</strong> · Include upper, lower, and a
                          number
                        </span>
                      </div>
                    )}
                  </div>

                  {mode === 'login' && (
                    <div style={{ textAlign: 'right' }}>
                      <Link to="/forgot-password" className="inline-link text-xs">
                        Forgot password?
                      </Link>
                    </div>
                  )}

                  <Button type="submit" fullWidth size="lg" loading={busy}>
                    {mode === 'register' ? 'Create account' : 'Sign in'}
                  </Button>
                </form>

                <p className="text-sm text-muted" style={{ textAlign: 'center' }}>
                  {mode === 'register' ? 'Already have an account? ' : 'New to Findly Campus? '}
                  <button
                    type="button"
                    className="link-inline"
                    onClick={() => {
                      setMode(mode === 'register' ? 'login' : 'register');
                      setError('');
                    }}
                  >
                    {mode === 'register' ? 'Sign in' : 'Create an account'}
                  </button>
                </p>
              </div>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
