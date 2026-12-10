import React, { useState } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { SUPPORTED_CURRENCIES } from '../constants/colors';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const { login, register } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState('USD');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: trimmedEmail, password });
      } else {
        await register({
          name: trimmedName,
          email: trimmedEmail,
          password,
          defaultCurrency,
        });
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          mode === 'login' ? 'Invalid email or password.' : 'Unable to create account.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#18181B] flex items-center justify-center p-4 sm:p-6">
      <main className="w-full max-w-[420px] animate-fade-in-up">
        <div className="bg-white border border-[#E4E4E7] rounded-3xl p-6 sm:p-8">
          {/* Wordmark & Subtitle */}
          <header className="text-center mb-6">
            <h1 className="text-xl font-bold text-[#18181B] tracking-tight">MoneyTracker</h1>
            <p className="text-xs text-[#71717A] mt-1">
              Sign in or create your ledger account
            </p>
          </header>

          {/* Segmented Tab Toggle */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-full p-1 grid grid-cols-2 gap-1 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`rounded-full py-2 px-4 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                mode === 'login'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`rounded-full py-2 px-4 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                mode === 'register'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              Register
            </button>
          </div>

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-[#18181B] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alice Smith"
                  required
                  className="w-full h-10 px-4 bg-white border border-[#E4E4E7] rounded-full text-sm text-[#18181B] placeholder:text-[#71717A]/70 focus:outline-none focus:border-[#18181B] transition-colors"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#18181B] mb-1.5">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full h-10 px-4 bg-white border border-[#E4E4E7] rounded-full text-sm text-[#18181B] placeholder:text-[#71717A]/70 focus:outline-none focus:border-[#18181B] transition-colors"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#18181B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full h-10 pl-4 pr-11 bg-white border border-[#E4E4E7] rounded-full text-sm text-[#18181B] placeholder:text-[#71717A]/70 focus:outline-none focus:border-[#18181B] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#71717A] hover:text-[#18181B] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-currency" className="block text-xs font-medium text-[#18181B] mb-1.5">
                  Default Currency
                </label>
                <div className="relative">
                  <select
                    id="auth-currency"
                    value={defaultCurrency}
                    onChange={(e) => setDefaultCurrency(e.target.value)}
                    className="w-full h-10 pl-4 pr-10 bg-white border border-[#E4E4E7] rounded-full text-sm text-[#18181B] appearance-none focus:outline-none focus:border-[#18181B] transition-colors cursor-pointer"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#71717A] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-2xl px-3.5 py-2.5 text-center"
              >
                {error}
              </p>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 bg-[#18181B] text-white rounded-full text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                  ? 'Continue'
                  : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
