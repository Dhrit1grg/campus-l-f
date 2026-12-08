import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailWarning } from 'lucide-react';
import { authApi } from '../api/auth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Card } from '../components/ui/index.js';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  const [status, setStatus] = useState(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) return;
    authApi
      .verifyEmail(token)
      .then(async res => {
        setStatus('verified');
        setMessage(res.message);
        await refreshUser();
      })
      .catch(err => {
        setStatus('error');
        setMessage(err.message);
      });
  }, [token, refreshUser]);

  async function handleResend() {
    setResending(true);
    try {
      const res = await authApi.resendVerification();
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setResending(false);
    }
  }

  return (
    <div style={{ minHeight: '80vh', display: 'grid', placeItems: 'center', padding: 'var(--space-4)' }}>
      <Card style={{ maxWidth: 460, width: '100%' }}>
        <div className="stack-md">
          {status === 'verifying' && (
            <>
              <h2>Verifying your email…</h2>
              <p className="text-sm text-muted">Hold on a second while we confirm your link.</p>
            </>
          )}

          {status === 'verified' && (
            <>
              <div className="row-sm" style={{ color: 'var(--color-success)' }}>
                <CheckCircle2 size={24} />
                <h2>Email verified</h2>
              </div>
              <p className="text-sm text-muted">{message}</p>
              <Link to="/app">
                <Button fullWidth>Go to Findly</Button>
              </Link>
            </>
          )}

          {(status === 'idle' || status === 'error') && (
            <>
              <div className="row-sm" style={{ color: 'var(--color-warning)' }}>
                <MailWarning size={24} />
                <h2>{status === 'error' ? 'Verification failed' : 'Verify your email'}</h2>
              </div>
              <p className="text-sm text-muted">
                {message ||
                  'Check your inbox for a verification link so you can post and claim items.'}
              </p>
              {user && !user.emailVerified && (
                <Button onClick={handleResend} loading={resending} fullWidth>
                  Resend verification email
                </Button>
              )}
              <Link to={user ? '/app' : '/login'}>
                <Button variant="secondary" fullWidth>
                  {user ? 'Back to dashboard' : 'Back to sign in'}
                </Button>
              </Link>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
