import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ReceiptText,
  BarChart3,
  GitFork,
  Users,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { getInitials } from '../utils/format';
import { TransactionModal } from './TransactionModal';
import { CreditModal } from './CreditModal';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', shortLabel: 'Ledger', icon: ReceiptText },
  { to: '/analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { to: '/credits', label: 'Credits & Splits', shortLabel: 'Credits', icon: GitFork },
  { to: '/categories', label: 'Categories & People', shortLabel: 'Groups', icon: Users },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
] as const;

const PAGE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/transactions': 'Transactions',
  '/analytics': 'Analytics',
  '/credits': 'Credits & Splits',
  '/categories': 'Categories & People',
  '/settings': 'Account Settings',
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { openTransactionModal, openCreditModal } = useLedger();
  const location = useLocation();

  const currency = user?.defaultCurrency || 'USD';
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'MoneyTracker';
  const initials = getInitials(user?.name);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#18181B]">
      {/* Fixed 220px Desktop Left Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-[220px] hidden lg:flex flex-col justify-between py-6 px-4 bg-white border-r border-[#E4E4E7] z-30">
        <div className="flex flex-col gap-8">
          <div className="px-3">
            <div className="text-lg font-bold tracking-tight text-[#18181B]">MoneyTracker</div>
            <div className="text-[11px] font-semibold tracking-wider uppercase text-[#71717A] mt-0.5">
              {currency} Ledger
            </div>
          </div>

          <nav aria-label="Main Navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 py-2.5 px-3.5 rounded-full text-[13px] transition-all duration-150 active:scale-[0.98] ${
                    isActive
                      ? 'bg-[#18181B] text-white font-semibold'
                      : 'text-[#71717A] font-medium hover:bg-[#FAFAFA] hover:text-[#18181B]'
                  }`
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User Profile Footer */}
        <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-center text-xs font-semibold text-[#18181B] shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[#18181B] truncate">
                {user?.name || 'Ledger User'}
              </div>
              <div className="text-[11px] text-[#71717A] truncate">{user?.email || ''}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded-full text-[#71717A] hover:text-[#B91C1C] hover:bg-[#FAFAFA] transition-all duration-150 active:scale-[0.98] shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="lg:pl-[220px] min-h-screen flex flex-col pb-24 lg:pb-12">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 bg-[#FAFAFA]/95 backdrop-blur-xs border-b border-[#E4E4E7]">
          <div className="flex justify-between items-center w-full px-4 sm:px-6 py-4 max-w-7xl mx-auto gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#18181B] truncate">
                {pageTitle}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#71717A] tabular-nums shrink-0">
                {currency}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openCreditModal(null)}
                className="px-3.5 sm:px-4 py-2 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5] transition-all duration-150 active:scale-[0.98]"
              >
                + Add Credit
              </button>
              <button
                type="button"
                onClick={() => openTransactionModal(null)}
                className="px-3.5 sm:px-4 py-2 rounded-full bg-[#18181B] text-white text-xs font-medium hover:opacity-90 transition-all duration-150 active:scale-[0.98]"
              >
                + Log Transaction
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">{children}</main>
      </div>

      {/* Mobile Docked Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 w-full z-40 flex justify-around items-center px-1.5 py-2 lg:hidden bg-white border-t border-[#E4E4E7]"
      >
        {NAV_ITEMS.map(({ to, shortLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center rounded-full px-2.5 py-1.5 transition-all duration-150 active:scale-[0.98] ${
                isActive
                  ? 'bg-[#18181B] text-white font-semibold'
                  : 'text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px]" />
            <span className="text-[10px] tracking-wide mt-0.5">{shortLabel}</span>
          </NavLink>
        ))}
      </nav>

      {/* Global Quick Action Modals */}
      <TransactionModal />
      <CreditModal />
    </div>
  );
}
