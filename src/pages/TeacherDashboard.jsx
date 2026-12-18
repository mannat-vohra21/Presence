import { useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import FItem from '../components/FItem';
import EmptyState from '../components/EmptyState';
import Link from '../components/Link';
import { DashboardApprovals } from '../components/LeaveCards';
import { BELOW_75_DEMO, QUICK_SEARCH_STUDENTS, TEACHER_ACTIVITIES, TEACHER_SIDEBAR, TODAYS_CLASSES } from '../data/content';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { CardFilterContext, cardFilter } from '../context/FilterContext';
import { perStudent } from '../utils/attendance';
import { attendedOf, classesNeeded } from '../utils/insights';
import { downloadCsv } from '../utils/exportCsv';
import { fmtPct } from '../utils/format';

export default function TeacherDashboard() {
  const { session, role } = useAuth();
  const { submitted } = useData();
  const [quickSearch, setQuickSearch] = useState('');

  /* real register data (teacher only) */
  const live = role === 'teacher' && submitted.length > 0;
  const belowAll = useMemo(
    () => perStudent(submitted).filter((s) => s.pct < 75).sort((a, b) => a.pct - b.pct),
    [submitted]
  );
  const dsSummary = useMemo(() => {
    const ds = perStudent(submitted.filter((r) => r.meta.subject === 'Data Structures'));
    if (!ds.length) return null;
    const avg = ds.reduce((a, s) => a + s.pct, 0) / ds.length;
    return { avg: fmtPct(avg), below: ds.filter((s) => s.pct < 75).length + ' students' };
  }, [submitted]);
  const summary = live && dsSummary ? dsSummary : { avg: '88.2%', below: '6 students' };

  /* Download the "below 75%" list as a spreadsheet. */
  function exportBelow() {
    const headers = ['Roll No', 'Name', 'Attendance %', 'Classes needed for 75%'];
    const rows = live
      ? belowAll.map((s) => [s.roll, s.name, Math.round(s.pct), classesNeeded(attendedOf(s.recs), s.recs.length)])
      : BELOW_75_DEMO.map((s) => [s.roll, s.name, parseInt(s.pct), s.need]);
    downloadCsv('students-below-75.csv', headers, rows);
  }

  const firstName = session && session.role !== 'student' ? session.name.replace(/^(Dr|Prof)\.?\s+/i, '').split(' ')[0] : 'Ravi';

  return (
    <AppShell
      sidebarLabel="Teacher navigation"
      sidebar={TEACHER_SIDEBAR}
      placeholder="Search your students…"
      chip={{ initials: 'RS', name: 'Ravi Sharma', role: 'Teacher · CS Dept' }}
    >
      <div className="page-wrap">
        <div className="breadcrumb">Teacher <span className="active">/ Dashboard</span></div>
        <div className="page-head">
          <div><h1>{'Welcome back, ' + firstName + ' 👋'}</h1><p>You have 3 classes scheduled and 5 approvals pending.</p></div>
          <Link href="attendance.html" className="btn btn-primary">Take Quick Attendance</Link>
        </div>

        <div className="grid-2">
          {/* TODAY'S CLASSES */}
          <div className="glass-card card">
            <h3 style={{ marginBottom: '16px' }}>Today's Classes</h3>
            <div className="activity-feed">
              {TODAYS_CLASSES.map((c) => (
                <FItem className="activity-item" key={c.n} text={[c.n, c.subject, c.meta, 'Start'].join(' ')}>
                  <div className="activity-dot" style={{ background: 'var(--accent-soft)', color: 'var(--accent-2)' }}>{c.n}</div>
                  <div className="activity-text"><b>{c.subject}</b><p>{c.meta}</p></div>
                  <Link href="attendance.html" className="btn btn-outline btn-sm">Start</Link>
                </FItem>
              ))}
            </div>
          </div>

          {/* CLASS SUMMARY */}
          <div className="glass-card card">
            <h3 style={{ marginBottom: '16px' }}>Class Summary — Data Structures</h3>
            <div className="calc-result-row"><span>Total students</span><b>58</b></div>
            <div className="calc-result-row"><span>Average attendance</span><b>{summary.avg}</b></div>
            <div className="calc-result-row"><span>Below 75% threshold</span><b style={{ color: 'var(--danger)' }}>{summary.below}</b></div>
            <Link href="student.html" className="btn btn-ghost btn-block mt-24">View students below 75%</Link>
          </div>
        </div>

        <div className="grid-2 mt-24">
          {/* PENDING APPROVALS */}
          <DashboardApprovals />

          {/* STUDENT SEARCH / QUICK LOOKUP */}
          <div className="glass-card card">
            <h3 style={{ marginBottom: '16px' }}>Quick Student Search</h3>
            <div className="toolbar-search mb-24" style={{ minWidth: 0 }}>
              <span className="ic">🔍</span>
              <input type="text" placeholder="Search by name or roll number…" value={quickSearch} onChange={(e) => setQuickSearch(e.target.value)} />
            </div>
            <CardFilterContext.Provider value={cardFilter(quickSearch, '')}>
              <div className="activity-feed">
                {QUICK_SEARCH_STUDENTS.map((s) => (
                  <FItem className="activity-item" key={s.name} text={[s.initials, s.name, s.meta, s.badgeText].join(' ')}>
                    <div className="avatar" style={{ width: '34px', height: '34px', fontSize: '12px' }}>{s.initials}</div>
                    <div className="activity-text"><b>{s.name}</b><p>{s.meta}</p></div>
                    <span className={'badge ' + s.badge}>{s.badgeText}</span>
                  </FItem>
                ))}
              </div>
            </CardFilterContext.Provider>
          </div>
        </div>

        {/* STUDENTS BELOW 75% */}
        <div className="glass-card table-card mt-24">
          <div className="page-wrap" style={{ paddingBottom: 0 }}>
            <div className="table-toolbar">
              <div>
                <h3>Students Below 75%</h3>
                <p className="text-dim" style={{ fontSize: '13px' }}>Flagged by the system for follow-up.</p>
              </div>
              <button className="btn btn-outline btn-sm" onClick={exportBelow}>⬇ Export CSV</button>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Roll No</th><th>Name</th><th>Attendance</th><th>Classes needed for 75%</th><th>Status</th></tr>
              </thead>
              <tbody>
                {!live &&
                  BELOW_75_DEMO.map((s) => (
                    <FItem as="tr" key={s.roll} text={[s.roll, s.name, s.pct, 'Warning'].join(' ')}>
                      <td>{s.roll}</td>
                      <td className="name-cell">{s.name}</td>
                      <td>{s.pct}</td>
                      <td>{s.need}</td>
                      <td><span className="badge absent">Warning</span></td>
                    </FItem>
                  ))}
                {live && belowAll.length === 0 && (
                  <FItem as="tr" text="No students below 75% 🎉">
                    <td colSpan="5"><EmptyState icon="🎉" title="No students below 75%" text="Everyone in your classes is on track." /></td>
                  </FItem>
                )}
                {live &&
                  belowAll.map((s) => (
                    <FItem as="tr" key={s.roll} text={[s.roll, s.name, Math.round(s.pct) + '%', 'Warning'].join(' ')}>
                      <td>{s.roll}</td>
                      <td className="name-cell">{s.name}</td>
                      <td>{Math.round(s.pct) + '%'}</td>
                      <td>{classesNeeded(attendedOf(s.recs), s.recs.length)}</td>
                      <td><span className="badge absent">Warning</span></td>
                    </FItem>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* RECENT ACTIVITIES */}
        <div className="glass-card card mt-24">
          <h3 style={{ marginBottom: '10px' }}>Recent Activities</h3>
          <div className="activity-feed">
            {TEACHER_ACTIVITIES.map((a) => (
              <FItem className="activity-item" key={a.text} text={[a.icon, a.who, a.text, a.time].join(' ')}>
                <div className="activity-dot" style={{ background: a.bg, color: a.color }}>{a.icon}</div>
                <div className="activity-text"><b>{a.who}</b><p>{a.text}</p></div>
                <span className="activity-time">{a.time}</span>
              </FItem>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
