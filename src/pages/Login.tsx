import { useState, useEffect, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Eye, EyeOff, Mail } from 'lucide-react';
import { resendVerification } from '../api/auth';
import { ApiError } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { Button, Input } from '../components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [needsVerify, setNeedsVerify] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { signIn, user } = useAuth();
  const passwordId = useId();

  useEffect(() => {
    if (user) {
      navigate('/home', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedsVerify(false);
    setResendMsg('');
    setLoading(true);
    try {
      const { error } = await signIn(email, password);
      if (error) {
        setError(error.message || 'Could not log in. Check your email and password.');
        if (
          (error instanceof ApiError && error.data?.requiresVerification) ||
          /verify your email/i.test(error.message || '')
        ) {
          setNeedsVerify(true);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error while logging in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm mx-auto space-y-4"
      >
        <div className="border border-gray-200 rounded-xl bg-white p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-2xl font-bold tracking-tight text-gray-900 hover:text-rose transition-colors min-h-[44px] px-2 inline-flex items-center justify-center"
            >
              BLverse
            </button>
            <h1 className="text-xl font-semibold text-gray-900">Log in</h1>
            <p className="text-sm text-gray-600">Welcome back to your watchlist and fandom.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={passwordId} className="block text-sm font-medium text-gray-800">
                  Password<span className="text-rose ml-0.5" aria-hidden="true">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-xs font-semibold text-rose hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id={passwordId}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 text-base text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 focus:border-rose transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-gray-500 hover:text-gray-800 rounded-r-lg"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 border border-rose/30 bg-rose-tint rounded-lg text-sm font-medium text-rose space-y-2.5"
              >
                <p>{error}</p>
                {needsVerify && (
                  <div className="space-y-2.5 pt-1">
                    <div
                      role="note"
                      className="p-2.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs flex items-start gap-2"
                    >
                      <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-700" />
                      <span>
                        If you don&apos;t see the email in your inbox, check your <strong>Spam</strong> or <strong>Junk</strong> folder before resending.
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      fullWidth
                      disabled={resending || !email.trim()}
                      onClick={async () => {
                        try {
                          setResending(true);
                          setResendMsg('');
                          const res = await resendVerification(email.trim());
                          setResendMsg(res.message || 'Verification email sent!');
                        } catch (err: any) {
                          setResendMsg(err?.message || 'Could not resend verification email.');
                        } finally {
                          setResending(false);
                        }
                      }}
                    >
                      <Mail size={14} />
                      {resending ? 'Sending...' : 'Resend verification email'}
                    </Button>
                    {resendMsg && (
                      <p className="text-xs text-gray-800">{resendMsg}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            <Button type="submit" variant="primary" fullWidth disabled={loading}>
              {loading ? 'Logging in...' : 'Log in'}
            </Button>
          </form>
        </div>

        <div className="border border-gray-200 rounded-xl bg-white p-4 text-center text-base text-gray-700 flex items-center justify-center gap-1">
          <span>Don&apos;t have an account?</span>
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="min-h-[44px] px-2 font-semibold text-rose hover:underline"
          >
            Sign up
          </button>
        </div>
      </motion.div>
    </div>
  );
}
