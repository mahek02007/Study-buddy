import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { BrandLogo } from '../common/BrandLogo.jsx';

const AuthLoadingScreen = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4">
    <BrandLogo size="lg" className="animate-pulse rounded-3xl" />
    <p className="font-display text-sm font-bold text-ink-700">Checking your LearnSphere session...</p>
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
