import { useContext, useRef, useState } from 'react';
import AppShell from '../components/AppShell';
import FItem from '../components/FItem';
import { MedicalApprovals } from '../components/LeaveCards';
import useRoleStyle from '../components/useRoleStyle';
import { MEDICAL_HISTORY_DEMO, sharedSidebar } from '../data/content';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { CardFilterContext, TopSearchContext, cardFilter, itemHidden } from '../context/FilterContext';
import { fmtDate, fmtRange } from '../utils/format';

const STATUS_FILTERS = ['All statuses', 'Pending', 'Approved', 'Rejected', 'Expired'];

/* ---------- student: apply form ---------- */
function MedicalForm({ style }) {
  const { role } = useAuth();
  const { addLeave } = useData();
  const toast = useToast();
  const formRef = useRef(null);
  const reason = useRef(null);
  const start = useRef(null);
  const end = useRef(null);
  const cert = useRef(null);

  function onStartChange() {
    end.current.min = start.current.value;
    if (end.current.value && end.current.value < start.current.value) end.current.value = start.current.value;
  }

  function onSubmit(e) {
    e.preventDefault();
    if (role !== 'student') { toast('Only students can apply for medical leave.', 'error'); return; }
    if (!reason.current.value.trim()) { toast('Please describe the medical reason.', 'error'); reason.current.focus(); return; }
    if (!start.current.value || !end.current.value) { toast('Select both start and end dates.', 'error'); return; }
    if (end.current.value < start.current.value) { toast('End date cannot be before start date.', 'error'); return; }
    if (!cert.current.files || !cert.current.files.length) { toast('Please attach your medical certificate.', 'error'); return; }
    addLeave('medical', {
      start: start.current.value,
      end: end.current.value,
      reason: reason.current.value.trim(),
      cert: cert.current.files[0].name,
    });
    formRef.current.reset();
    toast('Medical leave request submitted.', 'ok');
  }

  return (
    <div className="glass-card card" data-view-role="student" style={style}>
      <h3 style={{ marginBottom: '18px' }}>Apply for Medical Leave</h3>
      <form id="medical-request-card" ref={formRef} onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="med-reason">Reason</label>
          <textarea id="med-reason" ref={reason} rows="3" placeholder="Briefly describe the medical reason"></textarea>
        </div>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="med-start">Start date</label>
            <input type="date" id="med-start" ref={start} onChange={onStartChange} />
          </div>
          <div className="field">
            <label htmlFor="med-end">End date</label>
            <input type="date" id="med-end" ref={end} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="med-cert">Certificate upload</label>
          <input type="file" id="med-cert" ref={cert} accept=".pdf,.jpg,.png" />
        </div>
        <button type="submit" className="btn btn-primary btn-block">Submit Request</button>
      </form>
    </div>
  );
}

/* ---------- student: own history table ---------- */
function MedicalHistory({ style }) {
  const { myLeaves } = useData();
  const top = useContext(TopSearchContext);
  const [filter, setFilter] = useState(STATUS_FILTERS[0]);
  const card = cardFilter('', filter !== STATUS_FILTERS[0] ? filter : '');

  const stored = myLeaves
    .filter((r) => r.type === 'medical')
    .slice()
    .reverse()
    .map((r) => ({
      key: r.id,
      applied: fmtDate(r.appliedDate),
      duration: fmtRange(r.start, r.end),
      reason: r.reason,
      cert: r.cert || 'no file',
      status: r.status,
    }));
  const rows = stored.concat(MEDICAL_HISTORY_DEMO.map((r, i) => ({ ...r, key: 'demo' + i })));
  const item = (r) => ({ text: [r.applied, r.duration, r.reason, '📄 ' + r.cert, r.status].join(' '), badge: r.status });
  const shown = rows.filter((r) => !itemHidden(top, card, item(r))).length;

  return (
    <div className="glass-card table-card" data-view-role="student" style={style}>
      <div className="page-wrap" style={{ paddingBottom: 0 }}>
        <div className="table-toolbar">
          <div><h3>My Medical Leave History</h3></div>
          <div className="toolbar-filters">
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {STATUS_FILTERS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="table-scroll">
        <CardFilterContext.Provider value={card}>
          <table>
            <thead><tr><th>Applied</th><th>Duration</th><th>Reason</th><th>Certificate</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <FItem as="tr" key={r.key} {...item(r)}>
                  <td>{r.applied}</td>
                  <td>{r.duration}</td>
                  <td>{r.reason}</td>
                  <td>📄 {r.cert}</td>
                  <td><span className={'badge ' + r.status.toLowerCase()}>{r.status}</span></td>
                </FItem>
              ))}
            </tbody>
          </table>
        </CardFilterContext.Provider>
      </div>
      <div className="pagination"><span>{'Showing ' + shown + ' of ' + rows.length + ' requests'}</span></div>
    </div>
  );
}

export default function Medical() {
  const roleStyle = useRoleStyle();
  return (
    <AppShell
      sidebarLabel="Navigation"
      sidebar={sharedSidebar('medical.html')}
      placeholder="Search requests…"
      chip={{ initials: 'PN', name: 'Priya Nambiar', role: 'Student' }}
    >
      <div className="page-wrap">
        <div className="breadcrumb">Operations <span className="active">/ Medical Leave</span></div>
        <div className="page-head">
          <div><h1>Medical Leave</h1><p>Apply for leave and track approval status in one place.</p></div>
        </div>

        <div className="callout">
          ⚠️ <span>Medical leave requests are approvable only within <b>5 days</b> of submission. Requests left unreviewed past this window are automatically marked <b>Expired</b>. (UI illustration only.)</span>
        </div>

        <div className="grid-split-leave mb-24">
          {/* APPLICATION FORM (student only) */}
          <MedicalForm style={roleStyle('student')} />
          {/* TEACHER APPROVAL CARD (teacher only) */}
          <MedicalApprovals style={roleStyle('teacher')} />
        </div>

        {/* STATUS TABLE (student only — this student's own history) */}
        <MedicalHistory style={roleStyle('student')} />
      </div>
    </AppShell>
  );
}
