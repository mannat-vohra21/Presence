import { useCallback, useEffect, useRef, useState } from 'react';

function randomCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

/* Captcha state for one form: code, typed value, feedback, refresh. */
export function useCaptcha() {
  const [code, setCode] = useState(randomCaptcha);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState({ text: '', cls: '' });
  const [spinning, setSpinning] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const refresh = useCallback(() => {
    setSpinning(true);
    setCode(randomCaptcha());
    setInput('');
    setFeedback({ text: '', cls: '' });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSpinning(false), 400);
  }, []);

  /* true when the typed code matches; shows the right feedback either way */
  const verify = useCallback(() => {
    if (input.trim().toUpperCase() !== code) {
      refresh();
      setFeedback({ text: 'Captcha does not match. Please try again.', cls: 'err' });
      return false;
    }
    setFeedback({ text: 'Captcha verified.', cls: 'ok' });
    return true;
  }, [input, code, refresh]);

  return { code, input, setInput, feedback, spinning, refresh, verify };
}

/* The "Security check" field. `prefix` is 'login' or 'signup'. */
export default function CaptchaField({ prefix, captcha }) {
  return (
    <div className="field">
      <label htmlFor={prefix + '-captcha-input'}>Security check</label>
      <div className="captcha-box">
        <div className="captcha-display js-captcha-code" id={prefix + '-captcha'} data-value={captcha.code}>
          {captcha.code}
        </div>
        <button
          type="button"
          className={'captcha-refresh js-captcha-refresh' + (captcha.spinning ? ' spinning' : '')}
          aria-label="Refresh captcha"
          onClick={captcha.refresh}
        >
          ⟳
        </button>
      </div>
      <input
        type="text"
        id={prefix + '-captcha-input'}
        className="js-captcha-input"
        placeholder="Type the code above"
        required
        style={{ marginTop: '12px' }}
        value={captcha.input}
        onChange={(e) => captcha.setInput(e.target.value)}
      />
      <div className={'captcha-feedback' + (captcha.feedback.cls ? ' ' + captcha.feedback.cls : '')} id={prefix + '-captcha-feedback'}>
        {captcha.feedback.text}
      </div>
    </div>
  );
}
