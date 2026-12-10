import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usersApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { SUPPORTED_CURRENCIES } from '../constants/colors';
import { formatShortDate } from '../utils/format';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [defaultCurrency, setDefaultCurrency] = useState(user?.defaultCurrency || 'USD');
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setDefaultCurrency(user.defaultCurrency || 'USD');
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Name is required.');
      return;
    }

    setSaving(true);
    try {
      const updated = await usersApi.updateMe({
        name: trimmedName,
        defaultCurrency,
      });
      setUser(updated);
      setSavedMessage('Account settings updated.');
      setTimeout(() => {
        setSavedMessage(null);
      }, 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update account settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="py-4 sm:py-8">
      <div className="max-w-[420px] mx-auto animate-fade-in-up space-y-4">
        <section className="bg-white border border-[#E4E4E7] rounded-3xl p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-base font-semibold text-[#18181B]">Profile &amp; Preferences</h2>
            <p className="text-xs text-[#71717A] mt-1">
              Update your personal details and default ledger currency.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-name" className="text-xs font-medium text-[#18181B]">
                Name
              </label>
              <input
                id="settings-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full h-10 px-4 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] placeholder:text-[#71717A] focus:outline-none focus:border-[#18181B] transition-colors"
              />
            </div>

            {/* Email (Read-only) */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-email" className="text-xs font-medium text-[#18181B]">
                Email
              </label>
              <input
                id="settings-email"
                type="email"
                value={user?.email || ''}
                readOnly
                disabled
                className="w-full h-10 px-4 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-sm text-[#71717A] cursor-not-allowed"
              />
            </div>

            {/* Default Currency */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-currency" className="text-xs font-medium text-[#18181B]">
                Default Currency
              </label>
              <div className="relative">
                <select
                  id="settings-currency"
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value)}
                  className="w-full h-10 pl-4 pr-10 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] appearance-none focus:outline-none focus:border-[#18181B] transition-colors cursor-pointer"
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

            {savedMessage && (
              <div
                role="status"
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-medium text-[#15803D]"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{savedMessage}</span>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-2xl px-3.5 py-2.5"
              >
                {error}
              </p>
            )}

            <div className="pt-1">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-5 rounded-full bg-[#18181B] text-white text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        {/* Session Footer Card */}
        <section className="bg-white border border-[#E4E4E7] rounded-3xl px-6 py-4 flex items-center justify-between gap-3">
          <div className="text-xs text-[#71717A]">
            Member since{' '}
            <span className="tabular-nums font-medium text-[#18181B]">
              {formatShortDate(user?.createdAt)}
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] active:scale-[0.98] transition-all duration-150"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </section>
      </div>
    </div>
  );
}
