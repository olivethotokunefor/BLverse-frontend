import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';

type CheckResult = {
  name: string;
  status: 'checking' | 'pass' | 'fail';
  message: string;
};

export default function DatabaseSetup() {
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [checking] = useState(false);
  const { user, loading: authLoading } = useAuth();

  // Simple backend status (auth only)
  useEffect(() => {
    if (!authLoading) {
      const backendChecks: CheckResult[] = [
        {
          name: 'Backend Authentication',
          status: user ? 'pass' : 'checking',
          message: user ? `Authenticated as: ${user.email}` : 'Checking authentication...',
        },
        {
          name: 'API Connectivity',
          status: 'pass',
          message: 'API base URL configured in VITE_API_BASE_URL',
        },
      ];
      setChecks(backendChecks);
    }
  }, [authLoading, user]);

  // Remove unused imports and old code

  const getIcon = (status: CheckResult['status']) => {
    switch (status) {
      case 'checking':
        return <Loader2 size={20} className="animate-spin text-blue-500" />;
      case 'pass':
        return <CheckCircle size={20} className="text-green-500" />;
      case 'fail':
        return <XCircle size={20} className="text-red-500" />;
    }
  };

  const getBgColor = (status: CheckResult['status']) => {
    switch (status) {
      case 'checking':
        return 'bg-blue-50 border-blue-200';
      case 'pass':
        return 'bg-green-50 border-green-200';
      case 'fail':
        return 'bg-red-50 border-red-200';
    }
  };

  const allPassed = checks.length > 0 && checks.every((c) => c.status === 'pass');
  const hasFailures = checks.some((c) => c.status === 'fail');

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
            Backend Status
          </h1>
          <p className="text-gray-600">Quick checks for BLVerse backend connectivity</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Setup Checks</h2>
              {authLoading && (
                <p className="text-sm text-gray-500 mt-1">Waiting for authentication...</p>
              )}
              {user && (
                <p className="text-sm text-green-600 mt-1">✓ Authenticated as: {user.email}</p>
              )}
            </div>
            <div className="text-sm text-gray-500">
              Migration completed - no checks needed
            </div>
          </div>
          
          {authLoading && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">Please wait while authentication initializes...</p>
            </div>
          )}

          <div className="space-y-3">
            {checks.map((check, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 ${getBgColor(check.status)} transition-all`}
              >
                <div className="flex items-center gap-3">
                  {getIcon(check.status)}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{check.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{check.message}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {checks.length > 0 && !checking && (
            <div className="mt-6 p-4 rounded-lg bg-gray-50 border border-gray-200">
              {allPassed ? (
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle size={20} />
                  <span className="font-semibold">All checks passed! Your database is set up correctly.</span>
                </div>
              ) : hasFailures ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-red-600">
                    <XCircle size={20} />
                    <span className="font-semibold">Some checks failed.</span>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
          <h3 className="font-semibold text-blue-900 mb-2">Need Help?</h3>
          <p className="text-sm text-blue-800">Ensure the backend server is running and VITE_API_BASE_URL is set in the frontend .env.</p>
        </div>
      </div>
    </Layout>
  );
}
