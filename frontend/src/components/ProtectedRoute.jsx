import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, role = 'user' }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    const target = role === 'admin' ? '/admin/login' : '/login';
    return <Navigate to={target} state={{ from: location }} replace />;
  }

  if (role && user.accountType !== role) {
    return <Navigate to={user.accountType === 'admin' ? '/admin' : '/'} replace />;
  }

  return children;
}
