import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { formatApiError } from '../components/formatters';
import BrandLogo from '../components/BrandLogo';

export default function LoginPage() {
  const { isAuthenticated, loading, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAuthenticated) {
    return <Navigate to="/services" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(mode === 'login' ? 'Invalid email or password' : 'Please enter a valid work email.');
      return;
    }

    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: trimmedEmail, password });
      } else {
        await register({ email: trimmedEmail, password });
      }
      navigate('/services', { replace: true });
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return (
    <main className="min-h-screen bg-graph-grid auth-glow bg-surface flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-[440px]">
        <section className="bg-surface-container border border-white/[0.08] rounded-2xl p-6 sm:p-8 obsidian-window">
          <header className="text-center mb-8">
            <div className="inline-flex items-center justify-center gap-2.5 mb-4">
              <BrandLogo size={32} />
              <h1 className="font-headline text-headline-md text-on-surface tracking-tight">DeployTrace</h1>
            </div>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Rank recent deployments and trace root causes during incidents.
            </p>
          </header>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface-recessed border border-white/[0.06] mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`py-2 px-4 rounded-full font-label text-label-md font-semibold transition-colors duration-150 ${
                mode === 'login'
                  ? 'bg-on-surface text-surface'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`py-2 px-4 rounded-full font-label text-label-md font-semibold transition-colors duration-150 ${
                mode === 'register'
                  ? 'bg-on-surface text-surface'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 p-3.5 rounded-xl bg-accent-coral/10 border border-accent-coral/35 flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 text-accent-coral shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-accent-coral">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="work-email" className="block font-label text-label-md text-on-surface mb-2">
                Work Email
              </label>
              <input
                id="work-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="oncall@company.com"
                className="dt-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="block font-label text-label-md text-on-surface mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="dt-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === 'register' && (
                <p className="mt-2 font-body text-body-sm text-on-surface-variant">
                  Minimum 8 characters required.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg transition-all duration-150 hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-accent-cyan disabled:opacity-50"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </section>

        <p className="mt-6 text-center font-mono text-mono-sm text-on-surface-variant">
          JWT-protected workspace · SHA-256 webhook isolation
        </p>
      </div>
    </main>
  );
}
