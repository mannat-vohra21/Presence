import AppShell from '../components/AppShell';
import { useEffect } from 'react';
import Loadable from '../components/Skeleton';
import TrendChart from '../components/TrendChart';
import confetti from '../utils/confetti';
import HolidaysCard from '../components/HolidaysCard';
import AttendanceAlert from '../components/AttendanceAlert';
import PredictionCard from '../components/PredictionCard';
import Calculator from '../components/Calculator';
import FItem from '../components/FItem';
import Heatmap from '../components/Heatmap';
import Link from '../components/Link';
import RecentAttendance from '../components/RecentAttendance';
import Ring, { ringOffset } from '../components/Ring';
import SubjectBars, { subjectBarData } from '../components/SubjectBars';
import { STUDENT_HEATMAP, STUDENT_SIDEBAR, SUBJECTS_4, UPCOMING_CLASSES } from '../data/content';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { STAT_UI, pctOf } from '../utils/attendance';
import { initialsOf, fmtPct, today } from '../utils/format';

/* Overall ring for a student scope: demo values until records exist. */
export function overallRing(recs) {
  if (!recs.length) return { offset: '42', cls: '', label: '94.1%' };
  const pct = pctOf(recs);
  return { offset: ringOffset(pct), cls: pct < 75 ? 'red' : pct < 85 ? 'yellow' : '', label: fmtPct(pct) };
}

export default function StudentDashboard() {
  const { session, role } = useAuth();
  const { studentRecs } = useData();
  const recs = role === 'student' ? studentRecs : [];
  const ring = overallRing(recs);
  const bars = subjectBarData(SUBJECTS_4, recs);
  const allSafe = recs.length > 0 && bars.every((b) => b.value >= 75);

  /* 🎉 once per login session when every subject is 75% or more */
  useEffect(() => {
    if (allSafe && !sessionStorage.getItem('presence-celebrated')) {
      sessionStorage.setItem('presence-celebrated', '1');
      confetti();
    }
  }, [allSafe]);

  /* Today's Status card */
  let todayStatus = { cls: 'present', text: 'Present', note: 'Marked at 9:04 AM by Ravi Sharma for Data Structures.' };
  if (recs.length) {
    const todays = recs.filter((r) => r.meta.date === today());
    const last = todays[todays.length - 1];
    if (last) {
      const u = STAT_UI[last.status] || STAT_UI.p;
      todayStatus = { cls: u[3], text: u[4], note: 'Marked by ' + (last.teacher || 'your teacher') + ' for ' + (last.meta.subject || '') + '.' };
    } else {
      todayStatus = { cls: 'pending', text: 'Not marked', note: 'No attendance has been marked for you today.' };
    }
  }

  /* identity card */
  const idName = session ? session.name : 'Priya Nambiar';
  const idMeta = session ? (session.id ? session.id : 'ID not set') : 'Roll 21CS114 · Section G3 · Day Scholar';
  const idInitials = (session && initialsOf(session.name)) || 'PN';

  return (
    <AppShell
      sidebarLabel="Student navigation"
      sidebar={STUDENT_SIDEBAR}
      placeholder="Search subjects, records…"
      chip={{ initials: 'PN', name: 'Priya Nambiar', role: 'Student · G3' }}
    >
      <div className="page-wrap">
        <div className="breadcrumb">Student <span className="active">/ Dashboard</span></div>

        {/* 75% ALERT */}
        <AttendanceAlert bars={bars} />

        {/* PROFILE + TODAY */}
        <div className="grid-3 mb-24">
          <div className="glass-card card">
            <div className="flex gap-12" style={{ alignItems: 'center' }}>
              <div className="avatar" id="student-identity-avatar" style={{ width: '56px', height: '56px', fontSize: '18px' }}>{idInitials}</div>
              <div>
                <h3 id="student-identity-name" style={{ fontSize: '17px' }}>{idName}</h3>
                <p id="student-identity-meta" className="text-dim" style={{ fontSize: '13px' }}>{idMeta}</p>
              </div>
            </div>
          </div>
          <div className="glass-card card text-center">
            <Ring offset={ring.offset} cls={ring.cls} label={ring.label} sub="overall" />
          </div>
          <div className="glass-card card">
            <h4 style={{ fontSize: '14px', color: 'var(--text-dim)', marginBottom: '12px' }}>Today's Status</h4>
            <span className={'badge ' + todayStatus.cls} style={{ fontSize: '14px', padding: '8px 16px' }}>{todayStatus.text}</span>
            <p className="text-dim mt-24" style={{ fontSize: '13px' }}>{todayStatus.note}</p>
          </div>
        </div>

        <div className="grid-2 mb-24">
          {/* SUBJECT-WISE BREAKDOWN */}
          <div className="glass-card card">
            <h3 style={{ marginBottom: '18px' }}>Subject-wise Attendance</h3>
            <Loadable lines={4}><SubjectBars bars={bars} /></Loadable>
          </div>

          {/* CALENDAR */}
          <div className="glass-card card">
            <h3 style={{ marginBottom: '18px' }}>July Attendance Calendar</h3>
            <Heatmap cells={STUDENT_HEATMAP} />
            <p className="text-dim mt-24" style={{ fontSize: '12.5px' }}>Darker green = full day present · red = absent</p>
          </div>
        </div>

        <div className="grid-2 mb-24">
          {/* RECENT ATTENDANCE */}
          <div className="glass-card card">
            <h3 style={{ marginBottom: '16px' }}>Recent Attendance</h3>
            <Loadable lines={3}><RecentAttendance recs={recs} empty={role === 'student' && !recs.length} /></Loadable>
          </div>

          {/* UPCOMING CLASSES + QUICK ACTIONS */}
          <div className="glass-card card">
            <h3 style={{ marginBottom: '16px' }}>Upcoming Classes</h3>
            <div className="activity-feed mb-24">
              {UPCOMING_CLASSES.map((c) => (
                <FItem className="activity-item" key={c.subject} text={[c.icon, c.subject, c.meta].join(' ')}>
                  <div className="activity-dot" style={{ background: 'var(--accent-soft)', color: 'var(--accent-2)' }}>{c.icon}</div>
                  <div className="activity-text"><b>{c.subject}</b><p>{c.meta}</p></div>
                </FItem>
              ))}
            </div>
            <h4 style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--text-faint)', marginBottom: '12px' }}>Quick Actions</h4>
            <div className="flex gap-12" style={{ flexWrap: 'wrap' }}>
              <Link href="medical.html" className="btn btn-outline btn-sm">Apply Medical Leave</Link>
              <Link href="#calculator" to="student" className="btn btn-outline btn-sm">Attendance Calculator</Link>
              <Link href="reports.html" className="btn btn-outline btn-sm">View Reports</Link>
            </div>
          </div>
        </div>

        {/* TREND + PREDICTION */}
        <div className="grid-2 mb-24">
          <div className="glass-card card">
            <h3 style={{ marginBottom: '16px' }}>📈 Attendance Trend</h3>
            <Loadable lines={4}><TrendChart recs={recs} /></Loadable>
          </div>
          <PredictionCard recs={recs} />
        </div>

        {/* REST API: upcoming holidays */}
        <HolidaysCard />

        {/* ATTENDANCE CALCULATOR */}
        <Calculator />
      </div>
    </AppShell>
  );
}
