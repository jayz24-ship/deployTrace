import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-graph-grid bg-surface text-on-surface flex items-center justify-center p-6">
        <div className="bg-surface-container border border-white/[0.08] rounded-2xl obsidian-window px-5 py-3 flex items-center gap-2.5 font-body text-body-sm text-on-surface-variant">
          <Loader2 className="h-4 w-4 text-accent-cyan animate-spin" />
          Restoring workspace session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
