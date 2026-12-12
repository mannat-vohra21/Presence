/* ============================================================
   STATIC CONTENT — every repeated block of the original markup
   lives in an array and is rendered with .map().
   ============================================================ */

/* ---------- top navigation ---------- */
export const NAV_LINKS = [
  { href: 'index.html', label: 'Home', roles: 'public' },
  { href: 'index.html#features', label: 'Features', roles: 'public' },

  { href: 'pages/student.html', label: 'Dashboard', roles: 'student' },
  { href: 'pages/attendance.html', label: 'Attendance', roles: 'student' },
  { href: 'pages/medical.html', label: 'Medical Leave', roles: 'student' },
  { href: 'pages/student.html#calculator', label: 'Calculator', roles: 'student' },

  { href: 'pages/teacher.html', label: 'Dashboard', roles: 'teacher' },
  { href: 'pages/attendance.html', label: 'Attendance', roles: 'teacher' },
  { href: 'pages/attendance.html', label: 'Students', roles: 'teacher' },
  { href: 'pages/reports.html', label: 'Reports', roles: 'teacher' },
];

/* ---------- home page ---------- */
export const HERO_STATS = [
  { value: '1000+', label: 'Students tracked' },
  { value: '50+', label: 'Teachers onboard' },
  { value: '99.9%', label: 'Recording accuracy' },
];

export const HERO_CARDS = [
  { title: "Today's Attendance", value: '92.4%', valueClass: 'big blue', pos: { top: '6%', left: '4%' }, progress: 92 },
  { title: 'Present Now', value: '1,284', valueClass: 'big green', pos: { top: '42%', right: 0 }, badge: { cls: 'present', text: 'Live' } },
  { title: 'Medical Requests', value: '7', valueClass: 'big', valueStyle: { color: 'var(--warning)' }, pos: { bottom: '2%', left: '16%' }, badge: { cls: 'pending', text: 'Pending review' } },
];

export const FEATURES = [
  { icon: '📋', title: 'Live Attendance Register', text: 'Mark present, absent, late, medical or duty leave in seconds, grouped by section, subject and lecture.' },
  { icon: '🩺', title: 'Medical & Duty Leave', text: 'Certificate uploads, approval workflows and status tracking, all in one transparent timeline.' },
  { icon: '📊', title: 'Reports & Analytics', text: "Monthly, subject-wise and heatmap views that surface who needs attention before it's too late." },
  { icon: '🧮', title: 'Attendance Calculator', text: 'Plan ahead — see exactly how many classes you can miss and still stay in the safe zone.' },
  { icon: '🔔', title: 'Below-75% Alerts', text: 'Automatic warning badges and one-click notices for students falling under the attendance floor.' },
  { icon: '🔐', title: 'Role-based Access', text: 'Purpose-built dashboards for teachers and students — each seeing only their own data.' },
];

export const FOOTER_NAV = [
  { href: 'pages/login.html', label: 'Sign In' },
  { href: 'pages/attendance.html', label: 'Attendance' },
  { href: 'pages/reports.html', label: 'Reports' },
  { href: 'pages/settings.html', label: 'Settings' },
];

export const FOOTER_CONTACT = [
  'support@attendancemanager.edu',
  '+91 98765 43210',
  'Block C, University Campus, Ambala, Haryana',
];

/* ---------- sidebars ----------
   Each link: { href, ic, label, active?, role? (data-view-role) } */
export const TEACHER_SIDEBAR = [
  { title: 'Overview', links: [
    { href: 'teacher.html', ic: '🏠', label: 'Teacher Dashboard', active: true },
    { href: 'attendance.html', ic: '🎓', label: 'My Students' },
  ] },
  { title: 'Operations', links: [
    { href: 'attendance.html', ic: '📋', label: 'Take Attendance' },
    { href: 'medical.html', ic: '🩺', label: 'Leave Approvals' },
    { href: 'duty-leave.html', ic: '🗂️', label: 'Duty Leave' },
  ] },
  { title: 'Insight', links: [{ href: 'reports.html', ic: '📊', label: 'Reports' }] },
  { title: 'System', links: [{ href: 'settings.html', ic: '⚙️', label: 'Settings' }] },
];

export const STUDENT_SIDEBAR = [
  { title: 'Overview', links: [{ href: 'student.html', ic: '🏠', label: 'My Dashboard', active: true }] },
  { title: 'Operations', links: [
    { href: 'attendance.html', ic: '📋', label: 'Attendance' },
    { href: 'medical.html', ic: '🩺', label: 'Medical Leave' },
    { href: 'duty-leave.html', ic: '🗂️', label: 'Duty Leave' },
  ] },
  { title: 'Insight', links: [
    { href: 'reports.html', ic: '📊', label: 'Reports' },
    { href: '#calculator', ic: '🧮', label: 'Calculator', to: 'student' },
  ] },
  { title: 'System', links: [{ href: 'settings.html', ic: '⚙️', label: 'Settings' }] },
];

/* Shared sidebar of attendance / medical / duty / reports / settings.
   `activeHref` marks the current page's link. */
export function sharedSidebar(activeHref) {
  const groups = [
    { title: 'Overview', links: [
      { href: 'teacher.html', ic: '🏠', label: 'Dashboard', role: 'teacher' },
      { href: 'student.html', ic: '🏠', label: 'Dashboard', role: 'student' },
    ] },
    { title: 'Operations', links: [
      { href: 'attendance.html', ic: '📋', label: 'Attendance' },
      { href: 'medical.html', ic: '🩺', label: 'Medical Leave' },
      { href: 'duty-leave.html', ic: '🗂️', label: 'Duty Leave' },
    ] },
    { title: 'Insight', links: [{ href: 'reports.html', ic: '📊', label: 'Reports' }] },
    { title: 'System', links: [{ href: 'settings.html', ic: '⚙️', label: 'Settings' }] },
  ];
  return groups.map((g) => ({
    ...g,
    links: g.links.map((l) => ({ ...l, active: l.href === activeHref })),
  }));
}

/* ---------- teacher dashboard ---------- */
export const TODAYS_CLASSES = [
  { n: 1, subject: 'Data Structures', meta: 'Section G3 · Lecture 4 · 9:00–10:00 AM' },
  { n: 2, subject: 'Operating Systems', meta: 'Section G5 · Lecture 2 · 11:00–12:00 PM' },
  { n: 3, subject: 'Database Systems', meta: 'Section G8 · Lecture 6 · 2:00–3:00 PM' },
];

export const QUICK_SEARCH_STUDENTS = [
  { initials: 'PN', name: 'Priya Nambiar', meta: 'Roll 21CS114 · 94.1% attendance', badge: 'present', badgeText: 'On track' },
  { initials: 'KS', name: 'Karan Sethi', meta: 'Roll 21CS128 · 68.4% attendance', badge: 'absent', badgeText: 'Below 75%' },
];

export const BELOW_75_DEMO = [
  { roll: '21CS101', name: 'Aman', pct: '68%', need: 28 },
  { roll: '21CS114', name: 'Riya', pct: '72%', need: 12 },
  { roll: '21CS120', name: 'Karan', pct: '74%', need: 4 },
];

export const TEACHER_ACTIVITIES = [
  { icon: '✅', bg: 'var(--success-soft)', color: 'var(--success)', who: 'You', text: 'Submitted attendance for Section G5 — Operating Systems.', time: '45 min ago' },
  { icon: '🩺', bg: 'var(--accent-soft)', color: 'var(--accent-2)', who: 'You', text: 'Approved medical leave for Rohan Iyer.', time: 'Yesterday' },
];

/* ---------- student-facing demo data ---------- */
export const SUBJECTS_4 = [
  { name: 'Data Structures', pct: 96, cls: 'green' },
  { name: 'Operating Systems', pct: 91, cls: '' },
  { name: 'Database Systems', pct: 78, cls: '' },
  { name: 'Computer Networks', pct: 69, cls: 'red' },
];
export const SUBJECTS_3 = [SUBJECTS_4[0], SUBJECTS_4[1], SUBJECTS_4[3]];

export const TEACHER_REPORT_SUBJECTS = [
  { name: 'Data Structures', pct: 91, cls: 'green' },
  { name: 'Operating Systems', pct: 85, cls: '' },
  { name: 'Database Systems', pct: 79, cls: '' },
  { name: 'Computer Networks', pct: 72, cls: 'red' },
];

export const RECENT_ATTENDANCE_DEMO = [
  { icon: '✅', bg: 'var(--success-soft)', color: 'var(--success)', subject: 'Data Structures', meta: 'Lecture 4 · Today', badge: 'present', badgeText: 'Present' },
  { icon: '⏰', bg: 'var(--warning-soft)', color: 'var(--warning)', subject: 'Operating Systems', meta: 'Lecture 2 · Today', badge: 'late', badgeText: 'Late' },
  { icon: '🚫', bg: 'var(--danger-soft)', color: 'var(--danger)', subject: 'Computer Networks', meta: 'Lecture 6 · Yesterday', badge: 'absent', badgeText: 'Absent' },
];

export const UPCOMING_CLASSES = [
  { icon: '📘', subject: 'Database Systems', meta: '2:00 PM · Room 214' },
  { icon: '📗', subject: 'Computer Networks', meta: '3:15 PM · Room 108' },
];

const HEAT_WEEKS = [
  ['l4', 'l4', 'l3', 'l4', 'abs', 'l2', 'l4'],
  ['l4', 'l3', 'l4', 'l4', 'l1', 'l4', 'l4'],
  ['l3', 'abs', 'l4', 'l4', 'l4', 'l2', 'l4'],
  ['l4', 'l4', 'l4', 'l3', 'l4', 'l4', 'l4'],
];
export const STUDENT_HEATMAP = HEAT_WEEKS.flat();
export const REPORT_HEATMAP = HEAT_WEEKS.flat().concat(['l3', 'l4', 'l4']);

/* ---------- medical / duty demo rows ---------- */
export const MEDICAL_HISTORY_DEMO = [
  { applied: '22 Jul 2026', duration: '24–27 Jul', reason: 'Fever & viral infection', cert: 'report.pdf', status: 'Pending' },
  { applied: '03 Jun 2026', duration: '04–05 Jun', reason: 'Dental surgery', cert: 'certificate.pdf', status: 'Approved' },
  { applied: '19 Apr 2026', duration: '19 Apr', reason: 'Migraine', cert: 'note.jpg', status: 'Rejected' },
  { applied: '02 Feb 2026', duration: '02–03 Feb', reason: 'Food poisoning', cert: 'report.pdf', status: 'Expired' },
];

export const DUTY_DEMO = [
  { event: 'Inter-college Hackathon', date: '29 Jul 2026', applied: '25 Jul', status: 'Pending' },
  { event: 'State Chess Championship', date: '15–17 Jul 2026', applied: '10 Jul', status: 'Approved' },
  { event: 'University Sports Meet', date: '02 Jul 2026', applied: '28 Jun', status: 'Approved' },
  { event: 'Robotics Workshop', date: '18 Jun 2026', applied: '15 Jun', status: 'Rejected' },
];
export const DUTY_BASE = { Pending: 3, Approved: 11, Rejected: 2, total: 16 };

/* ---------- attendance register ---------- */
export const REGISTER_DEMO = [
  { roll: '21CS101', name: 'Aarav Malhotra', status: 'p' },
  { roll: '21CS102', name: 'Ishita Bose', status: 'a' },
  { roll: '21CS103', name: 'Karan Sethi', status: 'm' },
  { roll: '21CS104', name: 'Priya Nambiar', status: 'p' },
  { roll: '21CS105', name: 'Rohan Iyer', status: 'd' },
  { roll: '21CS106', name: 'Sana Fatima', status: 'l' },
];
export const STATUS_BUTTONS = [
  { code: 'p', title: 'Present', label: 'P' },
  { code: 'a', title: 'Absent', label: 'A' },
  { code: 'd', title: 'Duty Leave', label: 'D' },
  { code: 'm', title: 'Medical', label: 'M' },
  { code: 'l', title: 'Late', label: 'L' },
];
export const SUBJECT_OPTIONS = ['Data Structures', 'Operating Systems', 'Database Systems', 'Computer Networks'];
export const LECTURE_OPTIONS = ['Lecture 1', 'Lecture 2', 'Lecture 3', 'Lecture 4', 'Lecture 5', 'Lecture 6', 'Lecture 7', 'Lecture 8'];

/* ---------- reports ---------- */
export const WEEKLY_BARS = [
  { label: 'Wk 1', h: 88 },
  { label: 'Wk 2', h: 76 },
  { label: 'Wk 3', h: 93 },
  { label: 'Wk 4', h: 81 },
];
export const REPORT_TIMELINE = [
  { dot: 'done', title: 'Monthly report generated', date: '1 Jul 2026' },
  { dot: 'done', title: 'Below-75% list refreshed', date: '15 Jul 2026' },
  { dot: 'pending-dot', title: 'Next report due', date: '1 Aug 2026' },
];
export const SECTION_TABLE = [
  { section: 'Section A', group: 'G1–G3', students: 172, avg: '93.1%', below: 9, badge: 'present', trend: 'Improving' },
  { section: 'Section B', group: 'G4–G7', students: 168, avg: '88.4%', below: 14, badge: 'late', trend: 'Stable' },
  { section: 'Section C', group: 'G8–G11', students: 160, avg: '81.7%', below: 18, badge: 'absent', trend: 'Declining' },
  { section: 'Section D', group: 'G12–G14', students: 141, avg: '90.2%', below: 7, badge: 'present', trend: 'Improving' },
];

/* ---------- settings ---------- */
export const THEME_OPTIONS = [
  { label: 'Dark', swatch: { background: '#14161A', border: '1px solid var(--border-strong)' }, active: true },
  { label: 'Light', swatch: { background: '#EEF1E4' } },
  { label: 'System', swatch: { background: 'linear-gradient(90deg,#14161A 50%,#EEF1E4 50%)' } },
];
export const LANGUAGES = ['English', 'हिन्दी', 'Français', 'Español'];
export const LANG_CODES = ['en', 'hi', 'fr', 'es'];
export const SETTINGS_NAV = ['Theme', 'Language', 'Notifications', 'Account', 'Security'];
export const SETTINGS_NAV_ICONS = { Theme: '🎨', Language: '🌐', Notifications: '🔔', Account: '👤', Security: '🔒' };
/* Order matters: indexes are what's saved in localStorage (same as before). */
export const SETTINGS_TOGGLES = [
  { title: 'Email notifications', text: 'Leave approvals and attendance alerts', on: true },
  { title: 'Push notifications', text: 'Real-time updates on this device', on: true },
  { title: 'Weekly digest', text: 'Summary of attendance trends every Monday', on: false },
  { title: 'Two-factor authentication', text: 'Extra layer of security at sign in', on: false },
];
