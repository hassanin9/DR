import { Navigate } from 'react-router-dom';
import { useAuth } from '../../AuthProvider';

/**
 * PublicRoute / GuestRoute
 * Prevents authenticated users from accessing the /login route
 * by redirecting any user with an active session to the dashboard/home page ("/"),
 * allowing /login to be accessed only by unauthenticated guests.
 */
export default function PublicRoute({ children }) {
  const { user, admin, isAuthenticated, loading } = useAuth();

  // Prevent premature redirects while checking token/localStorage on initial load
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
      </div>
    );
  }

  const hasStoredToken = Boolean(
    localStorage.getItem('token') ||
    localStorage.getItem('docpoint_token') ||
    localStorage.getItem('clinicToken') ||
    sessionStorage.getItem('clinicToken')
  );

  // If an active session exists (user or valid token in localStorage), block access to /login
  if (isAuthenticated || user || admin || hasStoredToken) {
    return <Navigate replace to="/" />;
  }

  return children;
}
