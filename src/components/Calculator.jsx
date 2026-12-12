import { useEffect, useRef, useState } from 'react';
import Ring, { ringOffset } from './Ring';
import { useData } from '../context/DataContext';
import { useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import { KEY, load, remove, save } from '../utils/storage';
import { tally } from '../utils/attendance';
import { fmtPct } from '../utils/format';

/* ============================================================
   ATTENDANCE CALCULATOR
   percentage = (attended + DL + ML) ÷ total classes
   DL / ML come from the teacher's submitted registers.
   ============================================================ */
const DEFAULTS = { total: '120', attended: '98', future: '30' };

function initialValues() {
  const saved = load(KEY.calc, null);
  const v = { ...DEFAULTS };
  if (saved) {
    if (saved.custom) {
      v.total = saved.total; v.attended = saved.attended; v.future = saved.future;
    } else if (saved.future !== undefined) {
      v.future = saved.future;
    }
  }
  return v;
}

export default function Calculator() {
  const toast = useToast();
  const { studentRecs } = useData();
  const { navCount } = useRouter();

  const customRef = useRef(!!(load(KEY.calc, null) || {}).custom); // user typed their own numbers
  const [vals, setVals] = useState(initialValues);
  const [current, setCurrent] = useState({ value: '82', readOnly: false });
  const [result, setResult] = useState(null); // null = demo figures

  const c = tally(studentRecs);

  /* Fill total / attended from the register unless the user typed their own. */
  function prefill(v) {
    if (!customRef.current && studentRecs.length) {
      return { ...v, total: String(studentRecs.length), attended: String(c.p + c.l) };
    }
    return v;
  }

  function calculate(silent, v) {
    let total = parseFloat(v.total);
    const att = parseFloat(v.attended);
    let fut = parseFloat(v.future);
    if (isNaN(fut) || fut < 0) fut = 0;
    if (isNaN(total) || total <= 0) { if (!silent) toast('Enter total classes conducted (more than 0).', 'error'); return false; }
    if (isNaN(att) || att < 0) { if (!silent) toast('Enter a valid number for classes attended.', 'error'); return false; }
    if (att > total) { if (!silent) toast('Classes attended cannot be more than total classes.', 'error'); return false; }

    const eff = Math.min(att + c.d + c.m, total);
    const pct = (eff / total) * 100;

    let zone;
    if (pct >= 85) zone = { cls: 'safe', text: '✅ Safe Zone' };
    else if (pct >= 75) zone = { cls: 'warn', text: '⚠ Warning Zone' };
    else zone = { cls: 'danger', text: '🚫 Danger Zone' };

    setCurrent({ value: Math.round(pct * 10) / 10, readOnly: true });
    setResult({
      rows: [
        fmtPct((eff / (total + 1)) * 100),
        fmtPct((eff / (total + 2)) * 100),
        fmtPct((eff / (total + 5)) * 100),
        fmtPct(((eff + fut) / (total + fut)) * 100),
        pct >= 75 ? '0 — already safe' : Math.ceil(3 * total - 4 * eff) + ' classes',
      ],
      offset: ringOffset(pct),
      ringCls: pct < 75 ? 'red' : pct < 85 ? 'yellow' : 'green',
      label: fmtPct(pct),
      zone,
      note: 'Counted: ' + att + ' attended + ' + c.d + ' DL + ' + c.m + ' ML = ' + eff + ' of ' + total + ' classes',
    });
    save(KEY.calc, { total: v.total, attended: v.attended, future: v.future, custom: customRef.current });
    return true;
  }

  // Page switch / new register data -> refill from the register.
  useEffect(() => {
    setVals((v) => prefill(v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navCount, studentRecs]);

  // Any change of the numbers (or of DL / ML) -> recalculate silently.
  useEffect(() => {
    calculate(true, vals);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vals, c.d, c.m]);

  function onInput(field) {
    return (e) => {
      customRef.current = true;
      const value = e.target.value;
      setVals((v) => ({ ...v, [field]: value }));
    };
  }

  function onCalculate() {
    if (calculate(false, vals)) toast('Attendance calculated.', 'ok');
  }

  function onReset() {
    customRef.current = false;
    remove(KEY.calc);
    setVals(prefill({ ...DEFAULTS }));
    toast('Calculator reset.');
  }

  const rows = result ? result.rows : ['81.2%', '80.3%', '77.9%', '88.6%', '0 — already safe'];
  const zone = result ? result.zone : { cls: 'warn', text: '⚠ Warning Zone' };

  return (
    <div className="glass-card card mt-24" id="calculator" style={{ scrollMarginTop: '100px' }}>
      <h3 style={{ marginBottom: '6px' }}>Attendance Calculator</h3>
      <p className="text-dim mb-24" style={{ fontSize: '13.5px' }}>Plan ahead — see what your percentage looks like under different scenarios. UI only, no live calculation.</p>
      <div className="calc-grid">
        <div>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="calc-current">Current attendance %</label>
              <input
                type="number"
                id="calc-current"
                min="0"
                max="100"
                value={current.value}
                readOnly={current.readOnly}
                title={current.readOnly ? 'Calculated: (attended + DL + ML) ÷ total classes' : undefined}
                onChange={(e) => { if (!current.readOnly) setCurrent({ value: e.target.value, readOnly: false }); }}
              />
            </div>
            <div className="field"><label htmlFor="calc-total">Total classes conducted</label><input type="number" id="calc-total" value={vals.total} onChange={onInput('total')} /></div>
            <div className="field"><label htmlFor="calc-attended">Classes attended</label><input type="number" id="calc-attended" value={vals.attended} onChange={onInput('attended')} /></div>
            <div className="field"><label htmlFor="calc-future">Expected future classes</label><input type="number" id="calc-future" value={vals.future} onChange={onInput('future')} /></div>
          </div>
          <div className="flex gap-12 mt-24">
            <button type="button" className="btn btn-primary" onClick={onCalculate}>Calculate</button>
            <button type="button" className="btn btn-ghost" onClick={onReset}>Reset</button>
          </div>
        </div>
        <div>
          <div className="text-center mb-24">
            <Ring
              offset={result ? result.offset : '56'}
              cls={result ? result.ringCls : 'yellow'}
              label={result ? result.label : '82%'}
              sub={result ? 'current' : 'projected'}
            />
            <span className={'zone-tag ' + zone.cls + ' mt-24'}>{zone.text}</span>
            {result && (
              <p id="calc-leave-note" className="text-dim" style={{ fontSize: '12.5px', marginTop: '12px' }}>{result.note}</p>
            )}
          </div>
          <div className="calc-result-row"><span>If you bunk 1 class</span><b>{rows[0]}</b></div>
          <div className="calc-result-row"><span>If you bunk 2 classes</span><b>{rows[1]}</b></div>
          <div className="calc-result-row"><span>If you bunk 5 classes</span><b style={{ color: 'var(--danger)' }}>{rows[2]}</b></div>
          <div className="calc-result-row"><span>If you attend every class</span><b style={{ color: 'var(--success)' }}>{rows[3]}</b></div>
          <div className="calc-result-row"><span>Consecutive classes needed for 75%</span><b>{rows[4]}</b></div>
        </div>
      </div>
    </div>
  );
}
