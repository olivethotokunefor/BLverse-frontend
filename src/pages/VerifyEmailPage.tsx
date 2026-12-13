import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { verifyEmail } from '../api/auth';
import { Button } from '../components/ui';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Open the link from your email and try again.');
      return;
    }

    (async () => {
      try {
        const res = await verifyEmail(token);
        setStatus('success');
        setMessage(res.message || 'Email verified. Taking you to BLverse...');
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
    <div className="min-h-screen bg-white text-gray-900 flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-sm mx-auto border border-gray-200 rounded-xl bg-white p-6 sm:p-8 space-y-6 text-center">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-2xl font-bold tracking-tight text-gray-900 hover:text-rose transition-colors min-h-[44px] px-2 inline-flex items-center justify-center"
          >
            BLverse
          </button>
          <h1 className="text-xl font-semibold text-gray-900">Verify email</h1>
        </div>

        <div className="flex flex-col items-center gap-3 py-2">
          {status === 'pending' && (
            <div className="w-8 h-8 border-2 border-gray-200 border-t-rose rounded-full animate-spin" />
          )}
          {isSuccess && (
            <div className="w-12 h-12 rounded-full bg-rose-tint text-rose flex items-center justify-center">
              <CheckCircle2 size={24} />
            </div>
          )}
          {isError && (
            <div className="w-12 h-12 rounded-full bg-rose-tint text-rose flex items-center justify-center">
              <AlertCircle size={24} />
            </div>
          )}

          <p className={`text-base ${isError ? 'text-rose font-medium' : 'text-gray-700'}`}>
            {message}
          </p>
        </div>

        {isError && (
          <div className="space-y-2.5">
            <Button variant="primary" fullWidth onClick={() => navigate('/login')}>
              Log in
            </Button>
            <Button variant="outline" fullWidth onClick={() => navigate('/signup')}>
              Back to sign up
            </Button>
          </div>
        )}

        {isSuccess && (
          <Button variant="primary" fullWidth onClick={() => navigate('/home', { replace: true })}>
            Continue to BLverse
          </Button>
        )}
      </div>
    </div>
  );
}
