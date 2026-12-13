import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

type ProtectedRouteProps = {
  children: ReactNode;
};

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-gray-900 p-4">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 mx-auto border-2 border-gray-200 border-t-rose rounded-full animate-spin" />
          <p className="text-lg font-bold text-gray-900">BLverse</p>
          <p className="text-sm text-gray-600">Loading your session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
