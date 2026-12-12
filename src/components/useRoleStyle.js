import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

/* data-view-role gating: content for one role is hidden (display:none)
   for everyone else, including signed-out visitors. */
export default function useRoleStyle() {
  const { role } = useAuth();
  return useCallback(
    (viewRole, base) => (role && role === viewRole ? base : { ...(base || {}), display: 'none' }),
    [role]
  );
}
