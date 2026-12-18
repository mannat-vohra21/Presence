import { useRef, useState } from 'react';
import CaptchaField, { useCaptcha } from '../components/Captcha';
import Link from '../components/Link';
import { MIN_SPINNER, useAuth, wait } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

export default function Login() {
  const { login, setSession } = useAuth();
  const { navigate } = useRouter();
  const captcha = useCaptcha();

  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false); // blocks a double-click from firing two requests
  const [feedback, setFeedback] = useState({ text: '', cls: '' });

  /* Promise chain: server reply + minimum spinner time, then redirect. */
  function handleLogin() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFeedback({ text: '', cls: '' });

    let loggedIn;
    Promise.all([login(email.trim(), pass, remember), wait(MIN_SPINNER)])
      .then((results) => {
        loggedIn = results[0];
        setSession(loggedIn, remember);
        setFeedback({ text: 'Signed in! Redirecting…', cls: 'ok' });
        return wait(500);
      })
      .then(() => {
        navigate(loggedIn.role === 'student' ? 'student' : 'teacher'); // teacher + dean share the staff dashboard
      })
      .catch((err) => {
        setFeedback({ text: err.message, cls: 'err' });
      })
      .finally(() => {
        busyRef.current = false;
        setBusy(false);
      });
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!captcha.verify()) return;
    handleLogin();
  }

  return (
    <main className="auth-wrap">
      <div className="glass-card auth-card">
        <span className="eyebrow">Welcome back</span>
        <h1>Sign in to your account</h1>
        <p className="sub">Enter your credentials to reach your dashboard.</p>

        <form className="js-captcha-form" action="login.html" id="login-form" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="login-email">Email address</label>
            <input type="email" id="login-email" placeholder="you@institute.edu" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input type="password" id="login-password" placeholder="••••••••" required value={pass} onChange={(e) => setPass(e.target.value)} />
          </div>

          <div className="form-row">
            <label className="checkbox-row"><input type="checkbox" id="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)} /><span>Remember me</span></label>
            <Link href="#" className="link-accent">Forgot password?</Link>
          </div>

          <div id="login-auth-feedback" className={'captcha-feedback' + (feedback.cls ? ' ' + feedback.cls : '')}>{feedback.text}</div>

          <CaptchaField prefix="login" captcha={captcha} />

          <button type="submit" className={'btn btn-primary btn-block' + (busy ? ' is-loading' : '')} disabled={busy}>
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="divider-or">or</div>
        <button className="btn btn-ghost btn-block" type="button">Continue with Institute SSO</button>

        <p className="auth-switch">Don't have an account? <Link href="signup.html" className="link-accent">Create one</Link></p>
      </div>
    </main>
  );
}
