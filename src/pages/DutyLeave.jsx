import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import AppShell from '../components/AppShell';
import FItem from '../components/FItem';
import PageBtns from '../components/PageBtns';
import StatCard from '../components/StatCard';
import { DUTY_BASE, DUTY_DEMO, sharedSidebar } from '../data/content';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { CardFilterContext, TopSearchContext, cardFilter, itemHidden } from '../context/FilterContext';
import { fmtRange } from '../utils/format';

const STATUS_FILTERS = ['All statuses', 'Pending', 'Approved', 'Rejected'];

/* ---------- "New Request" modal ---------- */
function DutyModal({ onClose }) {
  const { addLeave } = useData();
  const toast = useToast();
  const eventRef = useRef(null);
  const [ev, setEv] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');

  useEffect(() => {
    if (eventRef.current) eventRef.current.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function onSubmit(e) {
    e.preventDefault();
    const name = ev.trim();
    const s = start;
    const en = end || s;
    if (!name) { toast('Enter the event or duty name.', 'error'); return; }
    if (!s) { toast('Select the start date.', 'error'); return; }
    if (en < s) { toast('End date cannot be before start date.', 'error'); return; }
    addLeave('duty', { start: s, end: en, reason: name })
      .then(() => { onClose(); toast('Duty leave request sent to the Dean.', 'ok'); })
      .catch((err) => toast(err.message, 'error'));
  }

  return createPortal(
    <div
      id="presence-duty-modal"
      style={{ position: 'fixed', top: 0, right: 0, bottom: 0, left: 0, zIndex: 9998, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.55)', padding: '20px' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <form className="glass-card card" style={{ width: '100%', maxWidth: '440px' }} onSubmit={onSubmit}>
        <h3 style={{ marginBottom: '18px' }}>New Duty Leave Request</h3>
        <div className="field"><label htmlFor="dl-event">Event / duty</label><input type="text" id="dl-event" ref={eventRef} placeholder="e.g. Inter-college Hackathon" value={ev} onChange={(e) => setEv(e.target.value)} /></div>
        <div className="grid-2">
          <div className="field"><label htmlFor="dl-start">From</label><input type="date" id="dl-start" value={start} onChange={(e) => setStart(e.target.value)} /></div>
          <div className="field"><label htmlFor="dl-end">To</label><input type="date" id="dl-end" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
        </div>
        <div className="flex gap-12" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" id="dl-cancel" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Submit Request</button>
        </div>
      </form>
    </div>,
    document.body
  );
}

/* ---------- body (inside the main area so it can read the topbar search) ---------- */
function DutyBody() {
  const { role } = useAuth();
  const { myLeaves } = useData();
  const toast = useToast();
  const top = useContext(TopSearchContext);
  const [modalOpen, setModalOpen] = useState(false);
  const closeModal = useCallback(() => setModalOpen(false), []);
  const [filter, setFilter] = useState(STATUS_FILTERS[0]);

  const mine = myLeaves.filter((r) => r.type === 'duty');
  const count = (status) => DUTY_BASE[status] + mine.filter((r) => r.status === status).length;

  const rows = mine
    .slice()
    .reverse()
    .map((r) => ({ key: r.id, event: r.reason, date: fmtRange(r.start, r.end), applied: fmtRange(r.appliedDate, r.appliedDate), status: r.status }))
    .concat(DUTY_DEMO.map((r, i) => ({ ...r, key: 'demo' + i })));

  const card = cardFilter('', filter !== STATUS_FILTERS[0] ? filter : '');
  const item = (r) => ({ text: [r.event, r.date, r.applied, r.status].join(' '), badge: r.status });
  const shown = rows.filter((r) => !itemHidden(top, card, item(r))).length;

  /* timeline follows the latest stored request */
  const latest = mine[mine.length - 1];
  let timeline = [
    { dot: 'done', title: 'Submitted', text: '25 Jul, 10:20 AM — Inter-college Hackathon' },
    { dot: 'done', title: 'Forwarded to Dean', text: '25 Jul, 10:21 AM — Dean notified' },
    { dot: 'pending-dot', title: 'Awaiting Approval', text: 'Expected response within 3 working days' },
  ];
  if (latest) {
    const when = fmtRange(latest.appliedDate, latest.appliedDate) + ', ' + latest.appliedTime;
    timeline = [
      { dot: 'done', title: 'Submitted', text: when + ' — ' + latest.reason },
      { dot: 'done', title: 'Forwarded to Dean', text: when + ' — Dean notified' },
      latest.status === 'Pending'
        ? { dot: 'pending-dot', title: 'Awaiting Approval', text: 'Expected response within 3 working days' }
        : { dot: 'done', title: latest.status, text: (latest.decidedBy || 'Dean') + (latest.comment ? ': ' + latest.comment : ' recorded the decision') },
    ];
  }

  function openModal() {
    if (role !== 'student') { toast('Only students can raise duty leave requests.', 'error'); return; }
    setModalOpen(true);
  }

  return (
    <div className="page-wrap">
      <div className="breadcrumb">Operations <span className="active">/ Duty Leave</span></div>
      <div className="page-head">
        <div><h1>Duty Leave</h1><p>Track official duty leave requests from submission to approval.</p></div>
        <button className="btn btn-primary" onClick={openModal}>New Request</button>
      </div>

      <div className="stat-grid">
        <StatCard icon="⏳" color="yellow" value={count('Pending')} label="Pending" />
        <StatCard icon="✅" color="green" value={count('Approved')} label="Approved" />
        <StatCard icon="✕" color="red" value={count('Rejected')} label="Rejected" />
      </div>

      <div className="grid-split-report">
        {/* REQUEST LIST */}
        <div className="glass-card table-card">
          <div className="page-wrap" style={{ paddingBottom: 0 }}>
            <div className="table-toolbar">
              <h3>All Requests</h3>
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
                <thead><tr><th>Event</th><th>Date</th><th>Applied</th><th>Status</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <FItem as="tr" key={r.key} {...item(r)}>
                      <td className="name-cell">{r.event}</td>
                      <td>{r.date}</td>
                      <td>{r.applied}</td>
                      <td><span className={'badge ' + r.status.toLowerCase()}>{r.status}</span></td>
                    </FItem>
                  ))}
                </tbody>
              </table>
            </CardFilterContext.Provider>
          </div>
          <div className="pagination">
            <span>{'Showing ' + shown + ' of ' + (DUTY_BASE.total + mine.length) + ' requests'}</span>
            <PageBtns labels={['1', '2', '›']} />
          </div>
        </div>

        {/* TIMELINE */}
        <div className="glass-card card">
          <h3 style={{ marginBottom: '20px' }}>Latest Request Timeline</h3>
          <div className="timeline">
            {timeline.map((t, i) => (
              <div className="timeline-item" key={i}>
                <div className={'timeline-dot ' + t.dot}></div>
                <b>{t.title}</b>
                <p className="text-dim" style={{ fontSize: '13px' }}>{t.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalOpen && <DutyModal onClose={closeModal} />}
    </div>
  );
}

export default function DutyLeave() {
  return (
    <AppShell
      sidebarLabel="Navigation"
      sidebar={sharedSidebar('duty-leave.html')}
      placeholder="Search requests…"
      chip={{ initials: 'AV', name: 'Arjun Verma', role: 'Student' }}
    >
      <DutyBody />
    </AppShell>
  );
}
