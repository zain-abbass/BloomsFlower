import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ADMIN_ROUTES } from '../../config/siteConfig';

export function ProtectedAdminRoute({ children }: { children: ReactNode }) {
  const { loading, isAdmin, isConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F4EC] text-[#174B38] p-6">
        <div className="flex items-center gap-3 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          <span>Verifying administrator access…</span>
        </div>
      </div>
    );
  }

  if (!isConfigured || !isAdmin) {
    return <Navigate to={ADMIN_ROUTES.login} state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
