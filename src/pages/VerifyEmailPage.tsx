import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { resendVerification, verifyEmail } from '../api/auth';
import { useAuth } from '../contexts/AuthContext';
import { Button, Input } from '../components/ui';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [message, setMessage] = useState('Verifying your email address...');

  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);

  const attemptedTokenRef = useRef<string | null>(null);
  const refreshProfileRef = useRef(refreshProfile);
  refreshProfileRef.current = refreshProfile;

  useEffect(() => {
    const token = searchParams.get('token')?.trim() || '';

    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Open the link from your email and try again.');
      return;
    }

    // Prevent React StrictMode double-mount from hitting the endpoint twice
    if (attemptedTokenRef.current === token) return;
    attemptedTokenRef.current = token;

    let timer: number | undefined;

    (async () => {
      try {
        setStatus('pending');
        setMessage('Verifying your email address...');
        const res = await verifyEmail(token);
        await refreshProfileRef.current();
        setStatus('success');
        setMessage(res.message || 'Email verified. Taking you to BLverse...');
        timer = window.setTimeout(() => navigate('/home', { replace: true }), 1500);
      } catch (err: any) {
        setStatus('error');
        setMessage(err?.message || 'Verification failed. The link may be invalid or expired.');
      }
    })();

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [searchParams, navigate]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim() || resending) return;
    try {
      setResending(true);
      setResendFeedback(null);
      const res = await resendVerification(resendEmail.trim());
      setResendFeedback(res.message || 'Verification email sent. Check your inbox.');
    } catch (err: any) {
      setResendFeedback(err?.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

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
          <div className="space-y-4 text-left">
            <form
              onSubmit={handleResend}
              className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3"
            >
              <Input
                label="Resend verification link"
                type="email"
                required
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Button
                type="submit"
                variant="outline"
                fullWidth
                size="sm"
                disabled={resending || !resendEmail.trim()}
              >
                <Mail size={15} />
                {resending ? 'Sending...' : 'Send new verification email'}
              </Button>
              {resendFeedback && (
                <p className="text-xs text-gray-700">{resendFeedback}</p>
              )}
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                Can&apos;t find it? Check your <strong>Spam</strong> or <strong>Junk</strong> folder and mark it as Not Spam.
              </p>
            </form>

            <div className="space-y-2.5">
              <Button variant="primary" fullWidth onClick={() => navigate('/login')}>
                Log in
              </Button>
              <Button variant="outline" fullWidth onClick={() => navigate('/signup')}>
                Back to sign up
              </Button>
            </div>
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
