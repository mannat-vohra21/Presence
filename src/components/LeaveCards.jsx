import { Fragment, useRef } from 'react';
import FItem from './FItem';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { fmtRange } from '../utils/format';

/* Approve / Reject — ONLY the dean can decide medical and duty leave
   (the server checks this too). Stored requests update their status
   (+ comment); the built-in demo cards remember the decision by name.
   Approving a request also turns the student's absences on those
   dates into Medical / Duty Leave, so their percentage goes up. */
function useDecide() {
  const { decideLeave, decideStatic } = useData();
  const toast = useToast();
  return (reqId, name, status, comment) => {
    if (!reqId) {
      decideStatic(name, status);
      toast('Leave ' + status.toLowerCase() + '.', status === 'Approved' ? 'ok' : 'error');
      return;
    }
    decideLeave(reqId, status, comment || '').then((r) => {
      if (!r) return; // failed: the error message was already shown
      const fixed = r.converted ? ' ' + r.converted + ' class' + (r.converted > 1 ? 'es' : '') + ' updated in the register.' : '';
      toast('Leave ' + status.toLowerCase() + '.' + fixed, status === 'Approved' ? 'ok' : 'error');
    });
  };
}

function Actions({ decided, onDecide }) {
  const { isDean } = useAuth();
  return (
    <div className="actions">
      {decided ? (
        <span className={'badge ' + decided.toLowerCase()}>{decided}</span>
      ) : isDean ? (
        <>
          <button className="btn btn-success btn-sm" onClick={() => onDecide('Approved')}>Approve</button>
          <button className="btn btn-danger btn-sm" onClick={() => onDecide('Rejected')}>Reject</button>
        </>
      ) : (
        <span className="badge pending" title="Medical and duty leave are approved by the Dean only">Awaiting Dean</span>
      )}
    </div>
  );
}

/* "View certificate" opens the uploaded file (served by the API). */
function CertLink({ reqId, has }) {
  if (!reqId || !has) return null;
  return (
    <a className="link-accent" href={'/api/leaves/' + encodeURIComponent(reqId) + '/certificate'} target="_blank" rel="noreferrer" style={{ fontSize: '13px' }}>
      📎 View certificate
    </a>
  );
}

/* ---------------- teacher dashboard: "Pending Leave Approvals" ---------------- */
function DashCard({ reqId, name, icon, title, sub, decided, hasFile }) {
  const decide = useDecide();
  const actionsText = decided || 'Approve Reject';
  return (
    <FItem className="leave-card" data-req-id={reqId} text={[icon, title, sub, actionsText].join(' ')}>
      <div className="file-thumb">{icon}</div>
      <div style={{ flex: 1 }}>
        <b>{title}</b>
        <p className="text-dim" style={{ fontSize: '13px', margin: '4px 0 0' }}>{sub}</p>
        <CertLink reqId={reqId} has={hasFile} />
        <Actions decided={decided} onDecide={(status) => decide(reqId, name, status, '')} />
      </div>
    </FItem>
  );
}

export function DashboardApprovals() {
  const { leaves, decisions } = useData();
  const pending = leaves.filter((r) => r.status === 'Pending' && (r.type === 'medical' || r.type === 'duty')).slice().reverse();

  return (
    <div className="glass-card card">
      <h3 style={{ marginBottom: '16px' }}>Pending Leave Approvals</h3>
      {pending.map((r) => (
        <Fragment key={r.id}>
          <DashCard
            reqId={r.id}
            name={r.studentName}
            icon={r.type === 'duty' ? '🗂️' : '🩺'}
            title={r.studentName + ' — ' + (r.type === 'duty' ? 'Duty' : 'Medical') + ' Leave'}
            sub={fmtRange(r.start, r.end) + ' · ' + r.reason + (r.cert ? ', certificate attached' : '')}
            hasFile={r.hasCertFile}
          />
          <hr className="rule" data-req-hr="1" />
        </Fragment>
      ))}
      <DashCard name="Meera Nair" icon="🩺" title="Meera Nair — Medical Leave" sub="24–27 Jul · Fever, certificate attached" decided={decisions['Meera Nair']} />
      <hr className="rule" />
      <DashCard name="Arjun Verma" icon="🗂️" title="Arjun Verma — Duty Leave" sub="29 Jul · Inter-college hackathon" decided={decisions['Arjun Verma']} />
    </div>
  );
}

/* ---------------- medical page (teacher): "Pending Approval" ---------------- */
function MedicalCard({ reqId, name, rollLine, dateLine, decided, hasFile }) {
  const decide = useDecide();
  const { isDean } = useAuth();
  const comment = useRef(null);
  const status = decided || 'Pending';
  const actionsText = decided || 'Approve Reject';
  return (
    <FItem
      className="leave-card"
      data-req-id={reqId}
      style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}
      text={['📄', name, rollLine, status, dateLine, actionsText].join(' ')}
    >
      <div className="file-thumb">📄</div>
      <div style={{ flex: 1 }}>
        <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div><b>{name}</b><p className="text-dim" style={{ fontSize: '13px' }}>{rollLine}</p></div>
          <span className={'badge ' + status.toLowerCase()}>{status}</span>
        </div>
        <p className="text-dim" style={{ fontSize: '13px', marginTop: '8px' }}>{dateLine}</p>
        <CertLink reqId={reqId} has={hasFile} />
        <div className="field mt-24"><textarea ref={comment} rows="2" placeholder="Add a comment (optional)" disabled={!!decided || !isDean}></textarea></div>
        <Actions
          decided={decided}
          onDecide={(s) => decide(reqId, name, s, comment.current ? comment.current.value.trim() : '')}
        />
      </div>
    </FItem>
  );
}

export function MedicalApprovals({ style }) {
  const { leaves, decisions } = useData();
  const pending = leaves.filter((r) => r.status === 'Pending' && r.type === 'medical').slice().reverse();

  return (
    <div className="glass-card card" data-view-role="teacher" style={style}>
      <h3 style={{ marginBottom: '18px' }}>Pending Approval</h3>
      {pending.map((r) => (
        <Fragment key={r.id}>
          <MedicalCard
            reqId={r.id}
            name={r.studentName}
            rollLine={'Roll ' + r.studentId + ' · ' + r.reason}
            dateLine={fmtRange(r.start, r.end) + ' · Applied ' + fmtRange(r.appliedDate, r.appliedDate) + (r.cert ? ' · Certificate: ' + r.cert : '')}
            hasFile={r.hasCertFile}
          />
          <hr className="rule" data-req-hr="1" />
        </Fragment>
      ))}
      <MedicalCard
        name="Meera Nair"
        rollLine="Roll 21CS119 · Fever & viral infection"
        dateLine="24 Jul – 27 Jul · Applied 22 Jul · Certificate attached"
        decided={decisions['Meera Nair']}
      />
      <p className="text-dim" style={{ fontSize: '12.5px' }}>Submitted 4 days ago — 1 day remaining before this request auto-expires.</p>
    </div>
  );
}
