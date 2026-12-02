import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LifeBuoy, Loader2, Lock, Mail, User as UserIcon, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

type Mode = 'signin' | 'signup';

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-11 h-11 rounded-2xl bg-sage-500 flex items-center justify-center shadow-soft">
        <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
          <path d="M10 9h8a4 4 0 0 1 0 8h-8zm0 8h10a4 4 0 0 1 0 8H10z" stroke="#FAF9F6" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      </div>
      <span className="font-heading font-extrabold text-2xl text-ink">
        Life<span className="text-sage-600">OS</span>
      </span>
    </div>
  );
}

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setNotice(null);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please tell us your name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      const result =
        mode === 'signin'
          ? await signIn(email, password)
          : await signUp(email, password, name);
      if (result.error) setError(result.error);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle background decoration */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sage-100 blur-3xl opacity-60" />
        <div className="absolute -bottom-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-champagne-100 blur-3xl opacity-50" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative w-full max-w-md"
      >
        <div className="bg-card border border-line rounded-2xl shadow-lifted p-8">
          <div className="flex justify-center mb-6">
            <Logo />
          </div>

          <div className="text-center mb-7">
            <h1 className="font-heading text-xl font-bold text-ink">
              {mode === 'signin' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="text-sm text-ink-soft mt-1">Your life, organized intelligently.</p>
          </div>

          <AnimatePresence mode="wait">
            {notice ? (
              <motion.div
                key="notice"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl bg-sage-100 border border-sage-200 px-4 py-3.5 mb-5 flex items-start gap-2.5"
              >
                <CheckCircle2 size={17} className="text-ok mt-0.5 shrink-0" />
                <p className="text-sm text-sage-700">{notice}</p>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={onSubmit}
                className="space-y-4"
                noValidate
              >
                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl bg-red-50 border border-red-200 text-err text-sm px-4 py-3"
                    role="alert"
                  >
                    {error}
                  </motion.p>
                )}

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="login-name" className="text-xs font-semibold text-ink-soft block mb-1.5">
                      Your name
                    </label>
                    <div className="relative">
                      <UserIcon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                      <input
                        id="login-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Morgan"
                        className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-ivory border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300 transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className="text-xs font-semibold text-ink-soft block mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-ivory border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300 transition"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="text-xs font-semibold text-ink-soft block mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-ivory border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300 transition"
                    />
                  </div>
                </div>

                <motion.button
                  type="submit"
                  disabled={busy}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full h-11 rounded-xl bg-sage-500 hover:bg-sage-600 text-white text-sm font-semibold shadow-soft flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {busy ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      {mode === 'signin' ? 'Signing in…' : 'Creating account…'}
                    </>
                  ) : (
                    <>
                      {mode === 'signin' ? 'Sign in' : 'Create account'}
                      <ArrowRight size={15} />
                    </>
                  )}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="mt-6 text-center text-sm">
            {mode === 'signin' ? (
              <p className="text-ink-soft">
                New to LifeOS?{' '}
                <button
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-sage-600 hover:text-sage-700 cursor-pointer"
                >
                  Create an account
                </button>
              </p>
            ) : (
              <p className="text-ink-soft">
                Already have an account?{' '}
                <button
                  onClick={() => switchMode('signin')}
                  className="font-semibold text-sage-600 hover:text-sage-700 cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-ink-faint mt-6 flex items-center justify-center gap-1.5">
          <LifeBuoy size={12} />
          Your documents are private to your account and always encrypted in transit.
        </p>
      </motion.div>
    </div>
  );
}
