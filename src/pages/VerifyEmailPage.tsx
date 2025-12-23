import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { verifyEmail } from '../api/auth';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Please use the link from your email.');
      return;
    }

    (async () => {
      try {
        const res = await verifyEmail(token);
        setStatus('success');
        setMessage(res.message || 'Email verified successfully. Redirecting you to BLVerse...');
        setTimeout(() => navigate('/home', { replace: true }), 2000);
      } catch (err: any) {
        setStatus('error');
        setMessage(err?.message || 'Verification failed. The link may be invalid or expired.');
      }
    })();
  }, [searchParams, navigate]);

  const isSuccess = status === 'success';
  const isError = status === 'error';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-100 via-pink-100 to-blue-100">
      <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl p-8 max-w-md w-full text-center space-y-4">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
          Verify your email
        </h1>
        <p className={`text-sm ${isError ? 'text-red-600' : 'text-gray-700'}`}>{message}</p>

        {isError && (
          <div className="space-y-3 mt-4">
            <button
              onClick={() => navigate('/signup')}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all"
            >
              Go back to sign up
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:border-purple-400 hover:text-purple-600 transition-all"
            >
              Go to login
            </button>
          </div>
        )}

        {isSuccess && (
          <p className="text-xs text-gray-500 mt-2">You will be redirected automatically. If not, you can close this tab.</p>
        )}
      </div>
    </div>
  );
}
