import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

/* Clears the simulated session, confirms, and returns to the home page. */
export default function useLogout() {
  const { clearSession } = useAuth();
  const { navigate } = useRouter();
  return useCallback((e) => {
    if (e) e.preventDefault();
    clearSession();
    window.alert('Successfully logged out.');
    navigate('home');
  }, [clearSession, navigate]);
}
