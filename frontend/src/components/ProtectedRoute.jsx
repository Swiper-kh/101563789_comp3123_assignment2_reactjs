import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Renders the child route only for logged-in users; otherwise redirects to /login
export default function ProtectedRoute() {
  const { isAuthenticated, logoutNotice } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname, notice: logoutNotice || { severity: 'info', text: 'Please log in to continue.' } }} />;
  }
  return <Outlet />;
}
