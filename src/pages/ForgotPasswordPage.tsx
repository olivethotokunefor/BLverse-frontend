import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Mail } from 'lucide-react';
import { forgotPassword } from '../api/auth';
import { Button, Input } from '../components/ui';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await forgotPassword(email.trim());
      setSentMessage(
        res.message ||
          'If an account exists for that email, a password reset link has been sent.'
      );
    } catch (err: any) {
      setError(err?.message || 'Could not send reset email. Please try again.');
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
            <h1 className="text-xl font-semibold text-gray-900">Forgot password</h1>
            <p className="text-sm text-gray-600">
              Enter your email and we&apos;ll send you a link to reset your password.
            </p>
          </div>

          {sentMessage ? (
            <div className="space-y-4 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-tint text-rose">
                <Mail size={24} />
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{sentMessage}</p>

              <div
                role="note"
                className="text-left p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs flex items-start gap-2"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Can&apos;t find it? Check your <strong>Spam</strong> or <strong>Junk</strong> folder and wait a minute before trying again.
                </span>
              </div>

              <Button variant="primary" fullWidth onClick={() => navigate('/login')}>
                Back to Log in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />

              {error && (
                <div
                  role="alert"
                  className="p-3 border border-rose/30 bg-rose-tint rounded-lg text-sm font-medium text-rose"
                >
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" fullWidth disabled={loading || !email.trim()}>
                {loading ? 'Sending link...' : 'Send reset link'}
              </Button>
            </form>
          )}
        </div>

        <div className="border border-gray-200 rounded-xl bg-white p-4 text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-rose"
          >
            <ArrowLeft size={15} />
            Back to Log in
          </button>
        </div>
      </motion.div>
    </div>
  );
}

