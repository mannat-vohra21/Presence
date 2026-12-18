import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react';

const addLeave = vi.fn();
const toast = vi.fn();
let role = 'student';
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ role }) }));
vi.mock('../context/DataContext', () => ({ useData: () => ({ addLeave }) }));
vi.mock('../context/ToastContext', () => ({ useToast: () => toast }));

import { MedicalForm } from '../pages/Medical';

afterEach(() => { cleanup(); vi.clearAllMocks(); role = 'student'; });

const file = (name, type, size = 10) => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};
function fill({ reason = 'Viral fever', start = '2026-12-01', end = '2026-12-03', cert } = {}) {
  fireEvent.change(screen.getByLabelText('Reason'), { target: { value: reason } });
  fireEvent.change(screen.getByLabelText('Start date'), { target: { value: start } });
  fireEvent.change(screen.getByLabelText('End date'), { target: { value: end } });
  if (cert) fireEvent.change(screen.getByLabelText('Certificate upload'), { target: { files: [cert] } });
}
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));

describe('Medical leave form', () => {
  it('asks for a reason first', () => {
    render(<MedicalForm />);
    submit();
    expect(toast).toHaveBeenCalledWith('Please describe the medical reason.', 'error');
    expect(addLeave).not.toHaveBeenCalled();
  });

  it('stops the end date from being earlier than the start date', () => {
    render(<MedicalForm />);
    const end = screen.getByLabelText('End date');
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-12-05' } });
    expect(end.min).toBe('2026-12-05');            // the calendar will not offer earlier days
    fireEvent.change(end, { target: { value: '2026-12-07' } });
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-12-10' } });
    expect(end.value).toBe('2026-12-10');          // a later start date pulls the end date along
  });

  it('requires a certificate', () => {
    render(<MedicalForm />);
    fill();
    submit();
    expect(toast).toHaveBeenCalledWith('Please attach your medical certificate.', 'error');
  });

  it('rejects a certificate over 2 MB and one that is not PDF/JPG/PNG', () => {
    render(<MedicalForm />);
    fill({ cert: file('big.pdf', 'application/pdf', 3 * 1024 * 1024) });
    submit();
    expect(toast).toHaveBeenCalledWith('Certificate must be smaller than 2 MB.', 'error');
    fill({ cert: file('notes.docx', 'application/msword') });
    submit();
    expect(toast).toHaveBeenCalledWith('Certificate must be a PDF, JPG or PNG.', 'error');
    expect(addLeave).not.toHaveBeenCalled();
  });

  it('only students may apply', () => {
    role = 'teacher';
    render(<MedicalForm />);
    submit();
    expect(toast).toHaveBeenCalledWith('Only students can apply for medical leave.', 'error');
  });

  it('sends a valid request with the certificate as a data URL and confirms', async () => {
    addLeave.mockResolvedValue({});
    render(<MedicalForm />);
    fill({ cert: file('fever.pdf', 'application/pdf') });
    submit();
    await waitFor(() => expect(addLeave).toHaveBeenCalledTimes(1));
    const [type, payload] = addLeave.mock.calls[0];
    expect(type).toBe('medical');
    expect(payload).toMatchObject({ start: '2026-12-01', end: '2026-12-03', reason: 'Viral fever', cert: 'fever.pdf' });
    expect(payload.certData).toMatch(/^data:.*base64,/);
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Medical leave request sent to the Dean.', 'ok'));
  });

  it('shows the server error if sending fails', async () => {
    addLeave.mockRejectedValue(new Error('Certificate must be smaller than 2 MB.'));
    render(<MedicalForm />);
    fill({ cert: file('fever.pdf', 'application/pdf') });
    submit();
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Certificate must be smaller than 2 MB.', 'error'));
  });
});
