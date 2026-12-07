import { useEffect, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useStudentStore } from '../../stores/useStudentStore';

export default function RequireProfile({ children }: { children: ReactNode }) {
  const { profile, status, error, load } = useStudentStore();
  useEffect(() => { if (status === 'idle') void load(); }, [status, load]);
  if (status === 'idle' || status === 'loading') return <p role="status" className="p-6 text-slate-500">Loading…</p>;
  if (status === 'error') return <p role="alert" className="p-6 text-red-600">Local storage is unavailable ({error}). Private browsing can block it. Lessons still work from the Lessons page.</p>;
  return profile ? <>{children}</> : <Navigate to="/onboarding" replace />;
}
