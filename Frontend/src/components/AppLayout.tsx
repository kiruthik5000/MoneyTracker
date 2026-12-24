import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  LayoutDashboard,
  ReceiptText,
  BarChart3,
  GitFork,
  Users,
  Settings,
  LogOut,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { getInitials } from '../utils/format';
import { TransactionModal } from './TransactionModal';
import { CreditModal } from './CreditModal';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassTabBar, GlassTabBarPanel } from './liquid-glass/glass-tab-bar';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', shortLabel: 'Ledger', icon: ReceiptText },
  { to: '/analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { to: '/credits', label: 'Credits & Splits', shortLabel: 'Credits', icon: GitFork },
  { to: '/categories', label: 'Categories & People', shortLabel: 'Groups', icon: Users },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
] as const;

const MOBILE_ITEMS = NAV_ITEMS.map(({ to, shortLabel, icon: Icon }) => ({
  value: to,
  label: shortLabel,
  icon: <Icon />,
}));

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { openTransactionModal, openCreditModal } = useLedger();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const activeItem = NAV_ITEMS.find(({ to }) => pathname === to || pathname.startsWith(to + '/'))
    ?? NAV_ITEMS[0];

  const currency = user?.defaultCurrency || 'USD';
  const pageTitle = activeItem.to === '/settings' ? 'Account Settings' : activeItem.label;

  return (
    <div className="min-h-dvh overflow-x-clip bg-canvas text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col border-r border-border bg-surface px-4 pt-6 pb-5 lg:flex">
        <div className="px-2 pb-5">
          <div className="text-lg font-bold tracking-tight">MoneyTracker</div>
          <div className="mt-0.5 text-xs font-semibold tracking-wider text-muted uppercase">
            {currency} Ledger
          </div>
        </div>

        <nav aria-label="Main navigation" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pt-2 pb-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = activeItem.to === to;
            return (
              <GlassButton
                key={to}
                asChild
                pull={false}
                material="tinted"
                icon={<Icon />}
                iconPosition="start"
                className={`w-full shrink-0 !justify-start !px-3 !text-[13px] border ${active
                  ? 'border-ink bg-ink text-white'
                  : 'border-border bg-white text-ink hover:bg-zinc-100'}`}
              >
                <Link to={to} aria-current={active ? 'page' : undefined}>{label}</Link>
              </GlassButton>
            );
          })}
        </nav>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-canvas text-xs font-semibold">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-medium">{user?.name || 'Ledger User'}</div>
              <div className="truncate text-[11px] text-muted">{user?.email}</div>
            </div>
          </div>
          <GlassButton
            size="sm"
            material="tinted"
            className="w-8 shrink-0 border border-border bg-white !px-0 text-ink"
            icon={<LogOut />}
            aria-label="Sign out"
            onClick={logout}
          />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-[220px]">
        <header className="relative z-20 border-b border-border bg-surface pt-[env(safe-area-inset-top)] lg:sticky lg:top-0">
          <div className="ledger-frame grid items-center gap-3 pt-4 pb-3.5 sm:flex sm:min-h-[4.75rem] sm:justify-between sm:gap-4 sm:py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{pageTitle}</h1>
              <span className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted">
                {currency}
              </span>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-2 sm:flex sm:shrink-0">
              <GlassButton aria-label="Add Credit" icon={<Plus />} iconPosition="start" material="tinted" className="min-w-0 border border-border bg-white !px-2 text-ink sm:!px-4" onClick={() => openCreditModal(null)}>
                Add Credit
              </GlassButton>
              <GlassButton aria-label="Log Transaction" icon={<Plus />} iconPosition="start" material="tinted" className="min-w-0 bg-ink !px-2 text-white sm:!px-4" onClick={() => openTransactionModal(null)}>
                Log Transaction
              </GlassButton>
            </div>
          </div>
        </header>

        <GlassTabBar
          aria-label="Mobile navigation"
          className="fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 mx-auto w-[calc(100%-1.5rem)] max-w-lg [--tab-bar-accent:var(--color-ink)] lg:hidden"
          style={{ width: undefined }}
          items={MOBILE_ITEMS}
          value={activeItem.to}
          onValueChange={(to) => { if (to !== activeItem.to) navigate(to); }}
        >
          {NAV_ITEMS.map(({ to }) => (
            <GlassTabBarPanel key={to} value={to} className="min-w-0 flex-1">
              {to === activeItem.to && (
                <main className="ledger-frame py-4 sm:py-6 xl:py-7">{children}</main>
              )}
            </GlassTabBarPanel>
          ))}
        </GlassTabBar>
      </div>

      <TransactionModal />
      <CreditModal />
    </div>
  );
}
