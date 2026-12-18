import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react';

/* Login talks to three contexts. We replace them with fakes so the test checks
   only what the Login page itself does. */
const login = vi.fn();
const setSession = vi.fn();
const navigate = vi.fn();
vi.mock('../context/AuthContext', () => ({
  MIN_SPINNER: 0,
  wait: () => Promise.resolve(),
  useAuth: () => ({ login, setSession }),
}));
vi.mock('../context/RouterContext', () => ({ useRouter: () => ({ navigate }) }));

import Login from '../pages/Login';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

function fillForm({ captcha } = {}) {
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: ' riya@gmail.com ' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: '123456' } });
  const code = document.getElementById('login-captcha').dataset.value;
  fireEvent.change(screen.getByPlaceholderText('Type the code above'), { target: { value: captcha ?? code } });
}
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

describe('Login page', () => {
  it('does not call the server when the captcha is wrong', () => {
    render(<Login />);
    fillForm({ captcha: 'WRONG' });
    submit();
    expect(screen.getByText('Captcha does not match. Please try again.')).toBeTruthy();
    expect(login).not.toHaveBeenCalled();
  });

  it('signs in with trimmed email, then sends a student to their dashboard', async () => {
    login.mockResolvedValue({ name: 'Riya', email: 'riya@gmail.com', role: 'student', id: '21CS114' });
    render(<Login />);
    fillForm();
    submit();
    expect(await screen.findByText('Signed in! Redirecting…')).toBeTruthy();
    expect(login).toHaveBeenCalledWith('riya@gmail.com', '123456', false);
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('student'));
  });

  it('sends the dean to the staff dashboard', async () => {
    login.mockResolvedValue({ name: 'Dr. Neha Kapoor', email: 'dean@gmail.com', role: 'dean', id: 'DEAN001' });
    render(<Login />);
    fillForm();
    submit();
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('teacher'));
  });

  it('shows the server error message and lets the user try again', async () => {
    login.mockRejectedValue(new Error('Incorrect email or password.'));
    render(<Login />);
    fillForm();
    submit();
    expect(await screen.findByText('Incorrect email or password.')).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign In' }).disabled).toBe(false));
  });
});
