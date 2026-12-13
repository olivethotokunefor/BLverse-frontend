import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Button, Input } from '../components/ui';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const { signUp } = useAuth();

  const passwordId = useId();
  const confirmId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please enter the same password twice.');
      return;
    }

    setLoading(true);
    const { error } = await signUp(email, password, username);
    setLoading(false);

    if (error) {
      setError(error.message || 'Could not create your account. Please try again.');
    } else {
      setSuccess(true);
      setTimeout(() => {
        navigate('/home');
      }, 1500);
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
            <h1 className="text-xl font-semibold text-gray-900">Sign up</h1>
            <p className="text-sm text-gray-600">Create an account to join BLverse.</p>
          </div>

          {success ? (
            <div className="py-6 text-center space-y-3">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-tint text-rose">
                <CheckCircle2 size={26} />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">Account created</h2>
              <p className="text-base text-gray-600">Taking you into BLverse...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="yourUsername"
                autoComplete="username"
                required
              />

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
                <label htmlFor={passwordId} className="block text-sm font-medium text-gray-800">
                  Password<span className="text-rose ml-0.5" aria-hidden="true">*</span>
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
                  Confirm password<span className="text-rose ml-0.5" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <input
                    id={confirmId}
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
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
                  className="p-3 border border-rose/30 bg-rose-tint rounded-lg text-sm font-medium text-rose"
                >
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" fullWidth disabled={loading}>
                {loading ? 'Creating account...' : 'Sign up'}
              </Button>
            </form>
          )}
        </div>

        {!success && (
          <div className="border border-gray-200 rounded-xl bg-white p-4 text-center text-base text-gray-700 flex items-center justify-center gap-1">
            <span>Have an account?</span>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="min-h-[44px] px-2 font-semibold text-rose hover:underline"
            >
              Log in
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
