import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/common/States';
import { ROLE_DASHBOARD_HOME } from '../constants';

export default function ProtectedRoute({ allowedRoles = [], requiredPermission = null, children }) {
  const { user, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARD_HOME[user.role] || '/'} replace />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to={ROLE_DASHBOARD_HOME[user.role] || '/'} replace />;
  }

  return children;
}
