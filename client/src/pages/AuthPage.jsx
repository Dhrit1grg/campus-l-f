import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Input } from '../components/ui/index.js';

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
      toast.success(mode === 'register' ? 'Account created! Check your email to verify.' : 'Welcome back!');
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-body phase2-auth">
      <section className="auth-shell">
        <div className="auth-visual">
          <Link to="/" className="brand brand-light">
            <span className="brand-mark">F</span>
            <span>Findly Campus</span>
          </Link>
          <div className="visual-copy">
            <span className="eyebrow light">SMART CAMPUS RECOVERY</span>
            <h1>
              Lost it?
              <br />
              <span>Let Findly connect the clues.</span>
            </h1>
            <p>
              Report a lost or found item in under a minute and get ranked suggestions based on the
              clues that matter.
            </p>
            <div className="feature-chips">
              <span>✓ Campus zones</span>
              <span>✓ Ranked matches</span>
              <span>✓ Proof of ownership</span>
            </div>
          </div>
        </div>

        <div className="auth-panel">
          <div className="auth-card">
            <span className="eyebrow">{mode === 'register' ? 'CREATE ACCOUNT' : 'WELCOME BACK'}</span>
            <h2>{mode === 'register' ? 'Join Findly Campus' : 'Sign in to Findly'}</h2>
            <p className="muted">
              {mode === 'register'
                ? 'Use your campus email so reports stay trusted.'
                : 'See your reports, claims, and possible matches.'}
            </p>

            <form className="stack-md" onSubmit={handleSubmit} style={{ marginTop: 'var(--space-4)' }}>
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
                      Strength: <strong>{strength.label}</strong> (include upper, lower, and a number)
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
                <div className="form-message error" role="alert">
                  {error}
                </div>
              )}

              <Button type="submit" fullWidth loading={busy}>
                {mode === 'register' ? 'Create account' : 'Continue'}
              </Button>
            </form>

            <p className="center muted text-sm" style={{ marginTop: 'var(--space-4)' }}>
              {mode === 'register' ? 'Already have an account? ' : 'New to Findly? '}
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setMode(mode === 'register' ? 'login' : 'register');
                  setError('');
                }}
              >
                {mode === 'register' ? 'Sign in' : 'Create an account'}
              </button>
            </p>

            <div className="demo-box">
              <strong>Local demo account</strong>
              <span>Run npm run seed first: demo@campus.edu · Demo@123</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
