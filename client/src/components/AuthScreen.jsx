import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthScreen() {
  const { signIn } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault(); setMessage(''); setBusy(true);
    try { await signIn({ name, email, password }, mode); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-body phase2-auth">
    <section className="auth-shell">
      <div className="auth-visual">
        <a className="brand brand-light" href="#"><span className="brand-mark">F</span><span>Findly Campus</span></a>
        <div className="visual-copy">
          <span className="eyebrow light">SMART CAMPUS RECOVERY</span>
          <h1>Lost it?<br /><span>Let Findly connect the clues.</span></h1>
          <p>Report a lost or found item and get ranked suggestions based on the clues that matter.</p>
          <div className="feature-chips"><span>✓ Campus zones</span><span>✓ Ranked matches</span><span>✓ Secure accounts</span></div>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <span className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'STUDENT REGISTRATION'}</span>
          <h2>{mode === 'login' ? 'Sign in to Findly' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'See your reports and possible matches.' : 'Use a password with 8+ characters, uppercase, lowercase and a number.'}</p>
          {message && <div className="form-message error">{message}</div>}
          <form className="stack-form" onSubmit={submit}>
            {mode === 'register' && <label>Full name<div className="input-wrap"><input value={name} onChange={e => setName(e.target.value)} required minLength="2" maxLength="80" placeholder="Your name" /></div></label>}
            <label>College email<div className="input-wrap"><input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@campus.edu" /></div></label>
            <label>Password<div className="input-wrap"><input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength="8" placeholder="Your password" /></div></label>
            <button className="primary-btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in →' : 'Create account →'}</button>
          </form>
          <p className="center muted">{mode === 'login' ? 'New to Findly?' : 'Already registered?'} <button className="link-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
          <div className="demo-box"><strong>Local demo account</strong><span>Run npm run seed first: demo@campus.edu · Demo@123</span></div>
        </div>
      </div>
    </section>
  </main>;
}
