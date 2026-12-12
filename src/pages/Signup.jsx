import { useRef, useState } from 'react';
import CaptchaField, { useCaptcha } from '../components/Captcha';
import Link from '../components/Link';
import { MIN_SPINNER, useAuth, wait } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

const EMPTY = { name: '', id: '', email: '', role: '', pass: '', confirm: '' };

export default function Signup() {
  const { signup, setSession } = useAuth();
  const { navigate } = useRouter();
  const captcha = useCaptcha();

  const [form, setForm] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [feedback, setFeedback] = useState({ text: '', cls: '' });

  const field = (k) => (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
  };

  /* Promise chain: create the account (+ minimum spinner time), sign in, redirect. */
  function handleSignup() {
    const data = {
      name: form.name.trim(),
      id: form.id.trim(),
      email: form.email.trim(),
      role: form.role,
      pass: form.pass,
      confirm: form.confirm,
    };
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFeedback({ text: '', cls: '' });

    Promise.all([signup(data), wait(MIN_SPINNER)])
      .then((results) => {
        const newUser = results[0]; // [serverReply, waitResult]
        setSession(newUser, false);
        setFeedback({ text: 'Account created! Taking you to your dashboard…', cls: 'ok' });
        return wait(700);
      })
      .then(() => {
        navigate(data.role === 'teacher' ? 'teacher' : 'student');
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
    handleSignup();
  }

  return (
    <main className="auth-wrap">
      <div className="glass-card auth-card">
        <span className="eyebrow">Create your account</span>
        <h1>Create your account</h1>
        <p className="sub">Set up access for teaching or learning.</p>

        <form className="js-captcha-form" action="login.html" id="signup-form" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="signup-name">Full name</label>
            <input type="text" id="signup-name" placeholder="Jordan Lee" required value={form.name} onChange={field('name')} />
          </div>

          <div className="field">
            <label htmlFor="signup-id">Roll No. / Employee ID</label>
            <input type="text" id="signup-id" placeholder="e.g. 21CS114 or EMP1042" required value={form.id} onChange={field('id')} />
          </div>

          <div className="field">
            <label htmlFor="signup-email">Email address</label>
            <input type="email" id="signup-email" placeholder="you@institute.edu" required value={form.email} onChange={field('email')} />
          </div>

          <div className="field">
            <label htmlFor="signup-role">Register as</label>
            <select id="signup-role" required value={form.role} onChange={field('role')}>
              <option value="">Select a role</option>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="signup-password">Password</label>
            <input type="password" id="signup-password" placeholder="Create a strong password" required value={form.pass} onChange={field('pass')} />
          </div>

          <div className="field">
            <label htmlFor="signup-confirm">Confirm password</label>
            <input type="password" id="signup-confirm" placeholder="Re-enter password" required value={form.confirm} onChange={field('confirm')} />
          </div>

          <div id="signup-auth-feedback" className={'captcha-feedback' + (feedback.cls ? ' ' + feedback.cls : '')}>{feedback.text}</div>

          <CaptchaField prefix="signup" captcha={captcha} />

          <label className="checkbox-row mb-24"><input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I agree to the Terms &amp; Privacy Policy</span></label>

          <button type="submit" className={'btn btn-primary btn-block' + (busy ? ' is-loading' : '')} disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">Already registered? <Link href="login.html" className="link-accent">Sign in instead</Link></p>
      </div>
    </main>
  );
}
