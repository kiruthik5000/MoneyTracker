import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { SUPPORTED_CURRENCIES } from '../constants/colors';
import { GlassButton } from '../components/liquid-glass/glass-button';
import { GlassTabs } from '../components/liquid-glass/glass-tabs';
import { LedgerInput, LedgerSelect } from '../components/LedgerFields';

type AuthMode = 'login' | 'register';

const AUTH_MODES = [
  { value: 'login', label: 'Sign In' },
  { value: 'register', label: 'Register' },
] as const;

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState('USD');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === 'register' && !trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: trimmedEmail, password });
      } else {
        await register({ name: trimmedName, email: trimmedEmail, password, defaultCurrency });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, mode === 'login' ? 'Invalid email or password.' : 'Unable to create account.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink sm:px-6">
      <section className="ledger-panel w-full max-w-[420px] animate-fade-in-up p-5 sm:p-8">
        <h1 className="mb-5 text-2xl font-bold tracking-tight">MoneyTracker</h1>
        <GlassTabs
          aria-label="Authentication mode"
          options={AUTH_MODES}
          value={mode}
          onValueChange={(next) => {
            setMode(next);
            setError(null);
          }}
          size="lg"
          className="mb-5 w-full [&_button]:flex-1"
        />

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-sm font-medium">Full Name</label>
              <LedgerInput id="auth-name" size="lg" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-sm font-medium">Email</label>
            <LedgerInput id="auth-email" size="lg" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-sm font-medium">Password</label>
            <div className="flex items-center gap-2">
              <LedgerInput
                id="auth-password"
                size="lg"
                className="min-w-0 flex-1"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <GlassButton
                size="lg"
                material="tinted"
                className="w-12 shrink-0 border border-border bg-white !px-0 text-ink"
                icon={showPassword ? <EyeOff /> : <Eye />}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((visible) => !visible)}
              />
            </div>
          </div>

          {mode === 'register' && (
            <LedgerSelect
              label="Default Currency"
              value={defaultCurrency}
              onValueChange={setDefaultCurrency}
              options={SUPPORTED_CURRENCIES.map(({ code, label }) => ({ value: code, label }))}
            />
          )}

          {error && <p role="alert" className="rounded-2xl border border-border bg-canvas px-4 py-3 text-sm">{error}</p>}

          <GlassButton type="submit" size="lg" material="tinted" className="w-full bg-ink text-white" disabled={submitting}>
            {mode === 'login'
              ? submitting ? 'Signing in…' : 'Continue'
              : submitting ? 'Creating account…' : 'Create Account'}
          </GlassButton>
        </form>
      </section>
    </main>
  );
}
