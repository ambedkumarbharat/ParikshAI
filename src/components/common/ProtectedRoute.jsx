import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from './LoadingSpinner';

/**
 * Wraps routes that require authentication.
 * - Not logged in → redirect to /
 * - Logged in but not onboarded → redirect to /onboarding (unless already there)
 * - Logged in + onboarded → render children
 */
export default function ProtectedRoute({ children, requireOnboarding = true }) {
  const { user, loading, isOnboarded } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (requireOnboarding && !isOnboarded) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}
