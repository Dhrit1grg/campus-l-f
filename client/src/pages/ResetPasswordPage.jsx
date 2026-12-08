import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth.js';
import { Button, Card, Input } from '../components/ui/index.js';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await authApi.resetPassword({ token, password });
      setDone(true);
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
          <h2>Choose a new password</h2>
          {done ? (
            <div className="stack-md">
              <div className="form-message success">Your password has been updated.</div>
              <Link to="/login">
                <Button fullWidth>Sign in with new password</Button>
              </Link>
            </div>
          ) : (
            <form className="stack-md" onSubmit={handleSubmit}>
              <Input
                label="New password"
                type="password"
                placeholder="8+ chars, upper, lower & number"
                value={password}
                onChange={e => setPassword(e.target.value)}
                minLength={8}
                required
              />
              {error && <div className="form-message error">{error}</div>}
              <Button type="submit" loading={busy} fullWidth disabled={!token}>
                Update password
              </Button>
              {!token && (
                <p className="text-xs text-muted">Missing reset token. Request a new link.</p>
              )}
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
