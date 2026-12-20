import { Navigate, useLocation } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const AuthLoadingScreen = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4">
    <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-lavender-100 text-lavender-600 shadow-card animate-pulse">
      <BookOpen className="h-7 w-7" />
    </div>
    <p className="font-display text-sm font-bold text-ink-700">Checking your Study Buddy session...</p>
  </div>
);

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
};

export const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
};
