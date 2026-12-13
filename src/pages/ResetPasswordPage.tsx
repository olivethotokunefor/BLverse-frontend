import { useId, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { resetPassword } from '../api/auth';
import { Button } from '../components/ui';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token')?.trim() || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const passwordId = useId();
  const confirmId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('Missing reset token. Please request a new password reset link.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await resetPassword(token, password);
      setSuccessMsg(
        res.message || 'Password reset successfully. You can now log in.'
      );
    } catch (err: any) {
      setError(err?.message || 'Could not reset password. The link may have expired.');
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
        className="w-full max-w-sm mx-auto"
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
            <h1 className="text-xl font-semibold text-gray-900">Reset password</h1>
            <p className="text-sm text-gray-600">Choose a new password for your account.</p>
          </div>

          {!token ? (
            <div className="space-y-4 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-tint text-rose">
                <AlertCircle size={24} />
              </div>
              <p className="text-sm text-rose font-medium">
                Missing reset token. Open the link from your email or request a new one.
              </p>
              <Button variant="primary" fullWidth onClick={() => navigate('/forgot-password')}>
                Request new reset link
              </Button>
            </div>
          ) : successMsg ? (
            <div className="space-y-4 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-tint text-rose">
                <CheckCircle2 size={24} />
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{successMsg}</p>
              <Button variant="primary" fullWidth onClick={() => navigate('/login', { replace: true })}>
                Go to Log in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor={passwordId} className="block text-sm font-medium text-gray-800">
                  New password<span className="text-rose ml-0.5" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <input
                    id={passwordId}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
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

              <div className="space-y-1.5">
                <label htmlFor={confirmId} className="block text-sm font-medium text-gray-800">
                  Confirm new password<span className="text-rose ml-0.5" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <input
                    id={confirmId}
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    required
                    className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 text-base text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 focus:border-rose transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-0 top-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-gray-500 hover:text-gray-800 rounded-r-lg"
                  >
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 border border-rose/30 bg-rose-tint rounded-lg text-sm font-medium text-rose space-y-2"
                >
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/forgot-password')}
                    className="text-xs font-semibold underline hover:text-gray-900"
                  >
                    Request a new reset link
                  </button>
                </div>
              )}

              <Button type="submit" variant="primary" fullWidth disabled={loading}>
                {loading ? 'Updating password...' : 'Update password'}
              </Button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}

