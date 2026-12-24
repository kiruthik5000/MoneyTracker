import { useEffect, useState, type FormEvent } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usersApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { SUPPORTED_CURRENCIES } from '../constants/colors';
import { formatShortDate } from '../utils/format';
import { GlassButton } from '../components/liquid-glass/glass-button';
import { toast } from '../components/liquid-glass/glass-toast';
import { LedgerInput, LedgerSelect } from '../components/LedgerFields';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [defaultCurrency, setDefaultCurrency] = useState(user?.defaultCurrency || 'USD');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setDefaultCurrency(user.defaultCurrency || 'USD');
    }
  }, [user]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Name is required.');
      return;
    }

    setSaving(true);
    try {
      const updated = await usersApi.updateMe({ name: trimmedName, defaultCurrency });
      setUser(updated);
      toast('Account settings updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update account settings.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ledger-stack mx-auto max-w-[420px] animate-fade-in-up">
      <section className="ledger-panel p-5 sm:p-7">
        <h2 className="mb-5 text-lg font-semibold tracking-tight">Profile &amp; Preferences</h2>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="settings-name" className="block text-sm font-medium">Name</label>
            <LedgerInput id="settings-name" size="lg" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="settings-email" className="block text-sm font-medium">Email</label>
            <LedgerInput id="settings-email" size="lg" type="email" value={user?.email || ''} readOnly />
          </div>
          <LedgerSelect
            label="Default Currency"
            size="lg"
            value={defaultCurrency}
            onValueChange={setDefaultCurrency}
            options={SUPPORTED_CURRENCIES.map(({ code, label }) => ({ value: code, label }))}
          />
          {error && <p role="alert" className="rounded-2xl border border-border bg-canvas px-4 py-3 text-sm">{error}</p>}
          <GlassButton type="submit" size="lg" material="tinted" className="w-full bg-ink text-white" disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </GlassButton>
        </form>
      </section>

      <section className="ledger-panel ledger-inset flex flex-wrap items-center justify-between gap-3 py-4">
        <p className="text-xs text-muted">
          Member since <span className="font-medium text-ink tabular-nums">{formatShortDate(user?.createdAt)}</span>
        </p>
        <GlassButton material="tinted" className="shrink-0 border border-border bg-white text-ink" icon={<LogOut />} iconPosition="start" onClick={logout}>
          Sign Out
        </GlassButton>
      </section>
    </div>
  );
}
