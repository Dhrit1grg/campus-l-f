import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/auth.js';
import { Button, Card, Input } from '../components/ui/index.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await authApi.forgotPassword(email);
      setSentMessage(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '80vh', display: 'grid', placeItems: 'center', padding: 'var(--space-4)' }}>
      <Card style={{ maxWidth: 440, width: '100%' }}>
        <div className="stack-md">
          <h2>Reset your password</h2>
          <p className="text-sm text-muted">
            Enter your campus email and we’ll send you a one-time reset link.
          </p>

          {sentMessage ? (
            <div className="stack-md">
              <div className="form-message success">{sentMessage}</div>
              <Link to="/login">
                <Button variant="secondary" fullWidth>
                  Back to sign in
                </Button>
              </Link>
            </div>
          ) : (
            <form className="stack-md" onSubmit={handleSubmit}>
              <Input
                label="College email"
                type="email"
                placeholder="you@campus.edu"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              {error && <div className="form-message error">{error}</div>}
              <Button type="submit" loading={busy} fullWidth>
                Send reset link
              </Button>
              <Link to="/login" className="text-sm text-muted" style={{ textAlign: 'center' }}>
                Back to sign in
              </Link>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
