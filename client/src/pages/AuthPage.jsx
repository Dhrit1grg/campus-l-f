import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Card, Input } from '../components/ui/index.js';

function passwordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 2) return { label: 'Weak', color: 'var(--color-danger)', pct: 35 };
  if (score <= 3) return { label: 'Fair', color: 'var(--color-warning)', pct: 65 };
  return { label: 'Strong', color: 'var(--color-success)', pct: 100 };
}

export default function AuthPage({ initialMode = 'login' }) {
  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
      <section className="auth-hero">
        <Link to="/" className="row-sm" style={{ fontWeight: 700, fontSize: 'var(--text-lg)' }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'rgba(255,255,255,0.18)',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            F
          </span>
          <span>Findly Campus</span>
        </Link>

        <div className="stack-md" style={{ maxWidth: 460 }}>
          <span
            className="text-xs"
            style={{ fontWeight: 700, letterSpacing: '0.08em', opacity: 0.85 }}
          >
            SMART CAMPUS RECOVERY
          </span>
          <h1>
            Lost it?
            <br />
            Let Findly connect the clues.
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.86)' }}>
            Report a lost or found item in under a minute and get ranked matches based on campus
            zones, dates, and identifying clues.
          </p>
          <div className="row-md row-wrap text-sm" style={{ color: 'rgba(255,255,255,0.9)' }}>
            <span className="row-xs">
              <CheckCircle2 size={16} /> Campus zones
            </span>
            <span className="row-xs">
              <CheckCircle2 size={16} /> Ranked matches
            </span>
            <span className="row-xs">
              <CheckCircle2 size={16} /> Proof of ownership
            </span>
          </div>
        </div>

        <span className="text-xs" style={{ opacity: 0.7 }}>
          Trusted by students, staff, and campus security.
        </span>
      </section>

      <section className="auth-form-pane">
        <div className="auth-form-card">
          <Card>
            <div className="stack-md">
              <div className="stack-xs">
                <span
                  className="text-xs"
                  style={{ fontWeight: 700, letterSpacing: '0.06em', color: 'var(--color-primary)' }}
                >
                  {mode === 'register' ? 'CREATE ACCOUNT' : 'WELCOME BACK'}
                </span>
                <h2>{mode === 'register' ? 'Join Findly Campus' : 'Sign in to Findly'}</h2>
                <p className="text-sm text-muted">
                  {mode === 'register'
                    ? 'Use your campus email so reports stay trusted.'
                    : 'See your reports, claims, and possible matches.'}
                </p>
              </div>

              <form className="stack-md" onSubmit={handleSubmit}>
                {mode === 'register' && (
                  <Input
                    label="Full name"
                    placeholder="Riya Sharma"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    minLength={2}
                    maxLength={80}
                    required
                  />
                )}

                <Input
                  label="College email"
                  type="email"
                  placeholder="you@campus.edu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                <div className="stack-xs">
                  <div style={{ position: 'relative' }}>
                    <Input
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="8+ characters"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      minLength={8}
                      required
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword(s => !s)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: 34,
                        background: 'none',
                        border: 'none',
                        padding: 6,
                        color: 'var(--color-text-subtle)'
                      }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  {mode === 'register' && password.length > 0 && (
                    <div className="stack-xs">
                      <div
                        style={{
                          height: 4,
                          borderRadius: 999,
                          background: 'var(--color-border)',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            width: `${strength.pct}%`,
                            height: '100%',
                            background: strength.color,
                            transition: 'width 150ms ease'
                          }}
                        />
                      </div>
                      <span className="text-xs text-muted">
                        Strength: <strong>{strength.label}</strong> (upper, lower, and a number)
                      </span>
                    </div>
                  )}
                </div>

                {mode === 'login' && (
                  <div style={{ textAlign: 'right' }}>
                    <Link
                      to="/forgot-password"
                      className="text-xs"
                      style={{ color: 'var(--color-primary)', fontWeight: 600 }}
                    >
                      Forgot password?
                    </Link>
                  </div>
                )}

                {error && (
                  <div className="alert alert--error" role="alert">
                    {error}
                  </div>
                )}

                <Button type="submit" fullWidth loading={busy}>
                  {mode === 'register' ? 'Create account' : 'Continue'}
                </Button>
              </form>

              <p className="text-sm text-muted" style={{ textAlign: 'center' }}>
                {mode === 'register' ? 'Already have an account? ' : 'New to Findly? '}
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

              <div
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-surface-muted)',
                  fontSize: 'var(--text-xs)'
                }}
              >
                <strong>Demo account:</strong>{' '}
                <span className="text-muted">demo@campus.edu · Demo@123 (after npm run seed)</span>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </main>
  );
}
