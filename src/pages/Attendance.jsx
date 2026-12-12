import confetti from '../utils/confetti';
import { useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import FItem from '../components/FItem';
import PageBtns from '../components/PageBtns';
import RecentAttendance from '../components/RecentAttendance';
import Ring from '../components/Ring';
import SubjectBars, { subjectBarData } from '../components/SubjectBars';
import useRoleStyle from '../components/useRoleStyle';
import { overallRing } from './StudentDashboard';
import { LECTURE_OPTIONS, REGISTER_DEMO, STATUS_BUTTONS, SUBJECT_OPTIONS, SUBJECTS_3, sharedSidebar } from '../data/content';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { CardFilterContext, cardFilter } from '../context/FilterContext';
import { today } from '../utils/format';

const REGISTER_FILTERS = ['All statuses', 'Present', 'Absent', 'Late'];
const remarkStyle = { background: 'transparent', border: '1px solid var(--border-strong)', borderRadius: '8px', padding: '6px 10px', color: 'var(--text)', fontSize: '13px' };

function groupBase(type) {
  return /host/i.test(type) ? 8 : 1;
}
function selKey(s) {
  return [s.type, s.group, s.subject, s.date, s.lecture].join('|');
}

/* ================= STUDENT VIEW: personal attendance only ================= */
function StudentAttendance({ style }) {
  const { role } = useAuth();
  const { studentRecs } = useData();
  const recs = role === 'student' ? studentRecs : [];
  const ring = overallRing(recs);
  return (
    <div data-view-role="student" style={style}>
      <div className="grid-2 mb-24">
        <div className="glass-card card text-center">
          <Ring offset={ring.offset} cls={ring.cls} label={ring.label} sub="overall" />
        </div>
        <div className="glass-card card">
          <h3 style={{ marginBottom: '16px' }}>Subject-wise Attendance</h3>
          <SubjectBars bars={subjectBarData(SUBJECTS_3, recs)} />
        </div>
      </div>
      <div className="glass-card card">
        <h3 style={{ marginBottom: '16px' }}>Recent Attendance</h3>
        <RecentAttendance recs={recs} />
      </div>
    </div>
  );
}

/* ================= TEACHER VIEW: full class register ================= */
function Register({ style }) {
  const { users } = useAuth();
  const me = useMe();
  const { attendance, saveRegisterRecord } = useData();
  const toast = useToast();

  const [type, setType] = useState('Day Scholar');
  const [groupIdx, setGroupIdx] = useState(0);
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [date, setDate] = useState(today);          // register opens on today's date
  const [lecture, setLecture] = useState(LECTURE_OPTIONS[0]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(REGISTER_FILTERS[0]);

  const base = groupBase(type);
  const sel = { type, group: 'G' + (base + groupIdx), subject, date, lecture };
  const currentRec = attendance[selKey(sel)];

  /* demo students + every registered student account */
  const rows = useMemo(() => {
    const list = REGISTER_DEMO.map((r) => ({ roll: r.roll, name: r.name }));
    const have = {};
    list.forEach((r) => { have[r.roll.toLowerCase()] = 1; });
    users.forEach((u) => {
      if (u.role !== 'student' || !u.id || have[u.id.toLowerCase()]) return;
      list.push({ roll: u.id, name: u.name });
      have[u.id.toLowerCase()] = 1;
    });
    return list;
  }, [users]);

  /* status / remark per roll number; the saved register for the opening
     class (if any) is applied on top of the demo statuses */
  const [statuses, setStatuses] = useState(() => {
    const s = {};
    REGISTER_DEMO.forEach((r) => { s[r.roll] = r.status; });
    if (currentRec) Object.keys(currentRec.rows).forEach((roll) => { s[roll] = currentRec.rows[roll].status; });
    return s;
  });
  const [remarks, setRemarks] = useState(() => {
    const m = {};
    if (currentRec) Object.keys(currentRec.rows).forEach((roll) => { m[roll] = currentRec.rows[roll].remark || ''; });
    return m;
  });

  // Rows added later (new sign-ups) take the open register's value, else Present.
  const statusOf = (roll) =>
    roll in statuses ? statuses[roll] : currentRec && currentRec.rows[roll] ? currentRec.rows[roll].status : 'p';
  const remarkOf = (roll) =>
    roll in remarks ? remarks[roll] : currentRec && currentRec.rows[roll] ? currentRec.rows[roll].remark || '' : '';

  /* The user picked another type / group / subject / date / lecture:
     load that class's saved register, or start a fresh one. */
  function changeSelection(next) {
    const n = { ...sel, ...next };
    if (next.type !== undefined) n.group = 'G' + groupBase(next.type);
    const rec = attendance[selKey(n)];
    const st = {};
    const rm = {};
    rows.forEach((r) => {
      if (rec) {
        const saved = rec.rows[r.roll];
        st[r.roll] = saved ? saved.status : statusOf(r.roll);
        rm[r.roll] = saved ? saved.remark || '' : remarkOf(r.roll);
      } else {
        st[r.roll] = 'p';
        rm[r.roll] = '';
      }
    });
    setStatuses(st);
    setRemarks(rm);
    if (rec) toast('Loaded ' + rec.state + ' register for this class.');
  }

  function saveRegister(state) {
    if (!sel.date) { toast('Pick a date first.', 'error'); return; }
    const out = {};
    const counts = { p: 0, a: 0, d: 0, m: 0, l: 0 };
    rows.forEach((r) => {
      const st = statusOf(r.roll);
      counts[st]++;
      out[r.roll] = { name: r.name, status: st, remark: remarkOf(r.roll).trim() };
    });
    saveRegisterRecord(selKey(sel), { state, savedAt: Date.now(), meta: sel, rows: out, counts, teacher: me.name });
    if (state === 'submitted') confetti();
    toast(
      (state === 'submitted' ? 'Attendance submitted — ' : 'Draft saved — ') +
        'P ' + counts.p + ' · A ' + counts.a + ' · D ' + counts.d + ' · M ' + counts.m + ' · L ' + counts.l,
      'ok'
    );
  }

  const card = cardFilter(search, filter !== REGISTER_FILTERS[0] ? filter : '', { isRegister: true });

  return (
    <div data-view-role="teacher" style={style}>
      {/* STEP TABS */}
      <div className="step-tabs">
        <div className="step done"><span className="n">✓</span>Student Type</div>
        <div className="step done"><span className="n">✓</span>Group</div>
        <div className="step current"><span className="n">3</span>Subject</div>
        <div className="step"><span className="n">4</span>Date &amp; Lecture</div>
        <div className="step"><span className="n">5</span>Register</div>
      </div>

      {/* SELECTION CARD */}
      <div className="glass-card card mb-24" id="attendance-form">
        <div className="grid-2 mb-24" style={{ gridTemplateColumns: '1fr' }}>
          <div className="field">
            <label htmlFor="student-type">Student Type</label>
            <select
              id="student-type"
              className="student-type-select"
              value={type}
              onChange={(e) => { setType(e.target.value); setGroupIdx(0); changeSelection({ type: e.target.value }); }}
            >
              <option>Day Scholar</option>
              <option>Hosteller</option>
            </select>
          </div>
          {/* groups only: the Section dropdown is hidden */}
          <div className="field" style={{ display: 'none' }}>
            <label htmlFor="section">Section</label>
            <select id="section">
              <option>Section A</option>
              <option>Section B</option>
              <option>Section C</option>
            </select>
          </div>
        </div>

        <div className="field mb-24">
          <label>Group (Day Scholar → G1–G7 · Hosteller → G8–G14)</label>
          <div className="group-pill-grid">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span
                key={i}
                className={'group-pill' + (i === groupIdx ? ' on' : '')}
                onClick={() => { setGroupIdx(i); changeSelection({ group: 'G' + (base + i) }); }}
              >
                {'G' + (base + i)}
              </span>
            ))}
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="subject">Subject</label>
            <select id="subject" value={subject} onChange={(e) => { setSubject(e.target.value); changeSelection({ subject: e.target.value }); }}>
              {SUBJECT_OPTIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="att-date">Date</label>
            <input type="date" id="att-date" value={date} onChange={(e) => { setDate(e.target.value); changeSelection({ date: e.target.value }); }} />
          </div>
          <div className="field">
            <label htmlFor="lecture">Lecture</label>
            <select id="lecture" value={lecture} onChange={(e) => { setLecture(e.target.value); changeSelection({ lecture: e.target.value }); }}>
              {LECTURE_OPTIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* REGISTER TABLE */}
      <div className="glass-card table-card" id="student-table">
        <div className="page-wrap" style={{ paddingBottom: 0 }}>
          <div className="table-toolbar">
            <div><h3>{'Student Register — ' + sel.group + ' · ' + sel.subject + ' · ' + sel.lecture}</h3></div>
            <div className="flex gap-12" style={{ flexWrap: 'wrap' }}>
              <div className="toolbar-search"><span className="ic">🔍</span><input type="text" placeholder="Search students…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              <div className="toolbar-filters">
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                  {REGISTER_FILTERS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>
        <div className="table-scroll">
          <CardFilterContext.Provider value={card}>
            <table>
              <thead>
                <tr><th>Roll No</th><th>Name</th><th>Status</th><th>Remarks</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const st = statusOf(r.roll);
                  const remark = remarkOf(r.roll);
                  return (
                    <FItem as="tr" key={r.roll} text={r.roll + ' ' + r.name + ' PADML'} typed={remark} status={st}>
                      <td>{r.roll}</td>
                      <td className="name-cell">{r.name}</td>
                      <td>
                        <div className="status-toggle">
                          {STATUS_BUTTONS.map((b) => (
                            <button
                              key={b.code}
                              className={b.code + (st === b.code ? ' on' : '')}
                              title={b.title}
                              onClick={() => setStatuses((s) => ({ ...s, [r.roll]: b.code }))}
                            >
                              {b.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td>
                        <input
                          type="text"
                          placeholder="Optional remark"
                          style={remarkStyle}
                          value={remark}
                          onChange={(e) => { const v = e.target.value; setRemarks((m) => ({ ...m, [r.roll]: v })); }}
                        />
                      </td>
                    </FItem>
                  );
                })}
              </tbody>
            </table>
          </CardFilterContext.Provider>
        </div>
        <div className="pagination">
          <span>{'Showing 1–' + rows.length + ' of ' + Math.max(58, rows.length) + ' students'}</span>
          <PageBtns labels={['1', '2', '3', '›']} />
        </div>
      </div>

      <div className="flex" style={{ justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
        <button className="btn btn-ghost" onClick={() => saveRegister('draft')}>Save Draft</button>
        <button className="btn btn-primary" onClick={() => saveRegister('submitted')}>Submit Attendance</button>
      </div>
    </div>
  );
}

export default function Attendance() {
  const roleStyle = useRoleStyle();
  return (
    <AppShell
      sidebarLabel="Navigation"
      sidebar={sharedSidebar('attendance.html')}
      placeholder="Search roll no or name…"
      chip={{ initials: 'RS', name: 'Ravi Sharma', role: 'Teacher' }}
    >
      <div className="page-wrap">
        <div className="breadcrumb">Operations <span className="active">/ Attendance</span></div>
        <div className="page-head" data-view-role="teacher" style={roleStyle('teacher')}>
          <div><h1>Attendance Register</h1><p>Select the group and class to open today's register.</p></div>
        </div>
        <div className="page-head" data-view-role="student" style={roleStyle('student')}>
          <div><h1>My Attendance</h1><p>Your own attendance record — not visible to other students.</p></div>
        </div>

        {/* STUDENT VIEW: personal attendance only */}
        <StudentAttendance style={roleStyle('student')} />

        {/* TEACHER VIEW: full class register */}
        <Register style={roleStyle('teacher')} />
      </div>
    </AppShell>
  );
}
