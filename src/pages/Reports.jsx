import AppShell from '../components/AppShell';
import Loadable from '../components/Skeleton';
import FItem from '../components/FItem';
import Heatmap from '../components/Heatmap';
import StatCard from '../components/StatCard';
import SubjectBars, { subjectBarData } from '../components/SubjectBars';
import useRoleStyle from '../components/useRoleStyle';
import { REPORT_HEATMAP, REPORT_TIMELINE, SECTION_TABLE, SUBJECTS_4, TEACHER_REPORT_SUBJECTS, WEEKLY_BARS, sharedSidebar } from '../data/content';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { STATUS_NAME, perStudent, pctOf, tally } from '../utils/attendance';
import { attendedOf, classesNeeded } from '../utils/insights';
import { downloadCsv } from '../utils/exportCsv';
import { fmtPct } from '../utils/format';

/* ================= STUDENT VIEW: personal report only ================= */
function StudentReport({ style }) {
  const { role } = useAuth();
  const { studentRecs, myLeaves } = useData();
  const isStudent = role === 'student';
  const recs = isStudent ? studentRecs : [];
  const bars = subjectBarData(SUBJECTS_4, recs);

  const overall = recs.length ? fmtPct(pctOf(recs)) : '94.1%';
  const below = recs.length ? bars.filter((b) => b.value < 75).length : 1;
  const leaveCount = 1 + (isStudent ? myLeaves.length : 0);

  /* Download every class record of this student. */
  function exportMine() {
    const headers = ['Date', 'Subject', 'Status', 'Marked by'];
    const rows = recs.length
      ? recs.map((r) => [r.meta.date || '', r.meta.subject || '', STATUS_NAME[r.status] || r.status, r.teacher])
      : bars.map((b) => ['Demo', b.name, b.value + '%', '']);
    downloadCsv('my-attendance-report.csv', headers, rows);
  }

  return (
    <div data-view-role="student" style={style}>
      <div className="page-head">
        <div><h1>My Report</h1><p>Your personal attendance summary — not visible to other students.</p></div>
        <button className="btn btn-primary" onClick={exportMine}>⬇ Download My Report</button>
      </div>
      <div className="stat-grid">
        <StatCard icon="📈" color="blue" trend="+1.2%" value={overall} label="Your Overall Attendance" />
        <StatCard icon="📅" color="green" value="21" label="Teaching Days This Month" />
        <StatCard icon="⚠️" color="yellow" value={below} label="Subjects Below 75%" />
        <StatCard icon="🧾" color="blue" value={leaveCount} label="Your Leave Requests" />
      </div>
      <div className="glass-card card mt-24">
        <h3 style={{ marginBottom: '18px' }}>Subject-wise Attendance</h3>
        <Loadable lines={4}><SubjectBars bars={bars} /></Loadable>
      </div>
    </div>
  );
}

/* ================= TEACHER VIEW: institute-wide analytics ================= */
function TeacherReport({ style }) {
  const { role } = useAuth();
  const { submitted, leaves } = useData();
  const isTeacher = role === 'teacher';
  const live = isTeacher && submitted.length > 0;

  const overall = live ? fmtPct(pctOf(submitted)) : '92.4%';
  const belowCount = live ? perStudent(submitted).filter((s) => s.pct < 75).length : 34;
  const leaveCount = 18 + (isTeacher ? leaves.length : 0);
  const bars = subjectBarData(TEACHER_REPORT_SUBJECTS, live ? submitted : []);

  /* One row per student: counts of each status + % + classes needed. */
  function exportAll() {
    const headers = ['Roll No', 'Name', 'Total', 'Present', 'Late', 'Absent', 'Duty Leave', 'Medical', 'Attendance %', 'Status', 'Classes needed for 75%'];
    if (!live) {
      const demo = SECTION_TABLE.map((r) => [r.section, r.group, r.students, r.avg, r.below, r.trend]);
      downloadCsv('section-report-demo.csv', ['Section', 'Group', 'Students', 'Avg. Attendance', 'Below 75%', 'Trend'], demo);
      return;
    }
    const rows = perStudent(submitted).map((s) => {
      const c = tally(s.recs);
      return [
        s.roll, s.name, s.recs.length, c.p, c.l, c.a, c.d, c.m,
        Math.round(s.pct * 10) / 10,
        s.pct < 75 ? 'Below 75%' : 'OK',
        classesNeeded(attendedOf(s.recs), s.recs.length),
      ];
    });
    downloadCsv('attendance-report.csv', headers, rows);
  }

  return (
    <div data-view-role="teacher" style={style}>
      <div className="page-head">
        <div><h1>Reports &amp; Analytics</h1><p>Monthly, subject-wise and trend views across the institute.</p></div>
        <button className="btn btn-primary" onClick={exportAll}>⬇ Export CSV</button>
      </div>

      <div className="stat-grid">
        <StatCard icon="📈" color="blue" trend="+0.6%" value={overall} label="Overall Attendance" />
        <StatCard icon="📅" color="green" value="21" label="Teaching Days This Month" />
        <StatCard icon="⚠️" color="yellow" value={belowCount} label="Students Below 75%" />
        <StatCard icon="🧾" color="blue" value={leaveCount} label="Leave Requests This Month" />
      </div>

      <div className="grid-2 mb-24">
        {/* WEEKLY REPORT */}
        <div className="glass-card card growlight">
          <h3 style={{ marginBottom: '18px' }}>Weekly Report</h3>
          <div className="bar-chart">
            {WEEKLY_BARS.map((w) => (
              <div className="bar-col" key={w.label}><div className="bar" style={{ height: w.h + '%' }}></div><span className="bar-label">{w.label}</span></div>
            ))}
          </div>
        </div>
        {/* SUBJECT-WISE */}
        <div className="glass-card card">
          <h3 style={{ marginBottom: '18px' }}>Subject-wise Attendance</h3>
          <Loadable lines={4}><SubjectBars bars={bars} /></Loadable>
        </div>
      </div>

      <div className="grid-split-heatmap mb-24">
        {/* HEATMAP */}
        <div className="glass-card card">
          <h3 style={{ marginBottom: '18px' }}>Attendance Heatmap — July</h3>
          <Heatmap cells={REPORT_HEATMAP} />
        </div>
        {/* TIMELINE */}
        <div className="glass-card card">
          <h3 style={{ marginBottom: '18px' }}>Report Timeline</h3>
          <div className="timeline">
            {REPORT_TIMELINE.map((t) => (
              <div className="timeline-item" key={t.title}>
                <div className={'timeline-dot ' + t.dot}></div>
                <b>{t.title}</b>
                <p className="text-dim" style={{ fontSize: '13px' }}>{t.date}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MONTHLY TABLE */}
      <div className="glass-card table-card">
        <div className="page-wrap" style={{ paddingBottom: 0 }}>
          <div className="table-toolbar">
            <h3>Monthly Attendance — By Section</h3>
            <div className="toolbar-filters"><select><option>July 2026</option><option>June 2026</option><option>May 2026</option></select></div>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Section</th><th>Group</th><th>Students</th><th>Avg. Attendance</th><th>Below 75%</th><th>Trend</th></tr></thead>
            <tbody>
              {SECTION_TABLE.map((r) => (
                <FItem as="tr" key={r.section} text={[r.section, r.group, r.students, r.avg, r.below, r.trend].join(' ')}>
                  <td className="name-cell">{r.section}</td><td>{r.group}</td><td>{r.students}</td><td>{r.avg}</td><td>{r.below}</td>
                  <td><span className={'badge ' + r.badge}>{r.trend}</span></td>
                </FItem>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination"><span>Showing 4 of 4 sections</span></div>
      </div>
    </div>
  );
}

export default function Reports() {
  const roleStyle = useRoleStyle();
  return (
    <AppShell
      sidebarLabel="Navigation"
      sidebar={sharedSidebar('reports.html')}
      placeholder="Search reports…"
      chip={{ initials: 'AK', name: 'Anya Kapoor', role: 'Admin' }}
    >
      <div className="page-wrap" id="analytics">
        <div className="breadcrumb">Insight <span className="active">/ Reports</span></div>
        <StudentReport style={roleStyle('student')} />
        <TeacherReport style={roleStyle('teacher')} />
      </div>
    </AppShell>
  );
}
