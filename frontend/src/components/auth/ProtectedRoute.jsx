import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { normalizeRole } from '../../utils/roles';
import { LoadingSkeleton } from '../common/LoadingSkeleton';

export function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map(normalizeRole);
    const currentRole = normalizeRole(user?.role);

    if (!normalizedAllowed.includes(currentRole)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return children;
}
