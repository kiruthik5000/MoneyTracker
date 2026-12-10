import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { creditsApi, transactionsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { formatAmount, formatIsoDate, sortByNewest } from '../utils/format';
import { LoadingScreen } from '../components/LoadingScreen';
import { LedgerDoodle } from '../components/LedgerDoodle';
import type {
  CreditResponse,
  CreditSummaryResponse,
  TransactionResponse,
  TransactionSummaryResponse,
} from '../types/api';

export function OverviewPage() {
  const { user } = useAuth();
  const { expenseGroups, refreshVersion, notifyDataChanged, openTransactionModal, openCreditModal } =
    useLedger();

  const currency = user?.defaultCurrency || 'USD';

  const [txSummary, setTxSummary] = useState<TransactionSummaryResponse>({
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
  });
  const [creditSummary, setCreditSummary] = useState<CreditSummaryResponse>({
    totalOwedByYou: 0,
    totalOwedToYou: 0,
    netBalance: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<TransactionResponse[]>([]);
  const [pendingCredits, setPendingCredits] = useState<CreditResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settlingId, setSettlingId] = useState<number | null>(null);

  const groupColorMap = useMemo(() => {
    const map = new Map<number, string>();
    expenseGroups.forEach((g) => {
      if (g.colour) map.set(g.id, g.colour);
    });
    return map;
  }, [expenseGroups]);

  const fetchDashboard = useCallback(async () => {
    setError(null);
    try {
      const [txSum, credSum, txs, creds] = await Promise.all([
        transactionsApi.summary(),
        creditsApi.summary(),
        transactionsApi.list(),
        creditsApi.list(),
      ]);
      setTxSummary(txSum);
      setCreditSummary(credSum);
      setRecentTransactions(sortByNewest(txs).slice(0, 6));
      setPendingCredits(sortByNewest(creds.filter((c) => !c.settled)).slice(0, 6));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard, refreshVersion]);

  const handleSettle = async (id: number) => {
    setSettlingId(id);
    setError(null);
    try {
      await creditsApi.settle(id);
      notifyDataChanged();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to settle credit.'));
    } finally {
      setSettlingId(null);
    }
  };

  if (loading) {
    return <LoadingScreen fullScreen={false} currency={currency} message="Loading overview..." />;
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboard}
            className="px-3 py-1 rounded-full bg-white border border-[#FECACA] text-[#B91C1C] font-medium hover:bg-[#FEF2F2]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Strips */}
      <section aria-label="Financial Summary" className="flex flex-col gap-4">
        {/* Cashflow Summary */}
        <div className="animate-fade-in-up" style={{ animationDelay: '40ms' }}>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Cashflow Summary
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">All-time Ledger</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#E4E4E7]">
            <div className="p-5 flex flex-col gap-1.5 hover:bg-[#FAFAFA] transition-colors">
              <span className="text-xs font-medium text-[#71717A]">Total Income</span>
              <span className="text-xl font-semibold tabular-nums text-[#15803D]">
                {formatAmount(txSummary.totalIncome, currency)}
              </span>
            </div>
            <div className="p-5 flex flex-col gap-1.5 hover:bg-[#FAFAFA] transition-colors">
              <span className="text-xs font-medium text-[#71717A]">Total Expense</span>
              <span className="text-xl font-semibold tabular-nums text-[#B91C1C]">
                {formatAmount(txSummary.totalExpense, currency)}
              </span>
            </div>
            <div className="p-5 flex flex-col gap-1.5 hover:bg-[#FAFAFA] transition-colors">
              <span className="text-xs font-medium text-[#71717A]">Net Balance</span>
              <span className="text-xl font-semibold tabular-nums text-[#18181B]">
                {formatAmount(txSummary.netBalance, currency, {
                  signed: true,
                  positive: txSummary.netBalance >= 0,
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Credits Summary (Unsettled) */}
        <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Credits Summary (Unsettled)
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">Open Splits</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#E4E4E7]">
            <div className="p-5 flex flex-col gap-1.5 hover:bg-[#FAFAFA] transition-colors">
              <span className="text-xs font-medium text-[#71717A]">To Receive</span>
              <span className="text-xl font-semibold tabular-nums text-[#15803D]">
                {formatAmount(creditSummary.totalOwedToYou, currency)}
              </span>
            </div>
            <div className="p-5 flex flex-col gap-1.5 hover:bg-[#FAFAFA] transition-colors">
              <span className="text-xs font-medium text-[#71717A]">To Pay</span>
              <span className="text-xl font-semibold tabular-nums text-[#B91C1C]">
                {formatAmount(creditSummary.totalOwedByYou, currency)}
              </span>
            </div>
            <div className="p-5 flex flex-col gap-1.5 hover:bg-[#FAFAFA] transition-colors">
              <span className="text-xs font-medium text-[#71717A]">Net Credit Position</span>
              <span className="text-xl font-semibold tabular-nums text-[#18181B]">
                {formatAmount(creditSummary.netBalance, currency, {
                  signed: true,
                  positive: creditSummary.netBalance >= 0,
                })}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Split: Two Clean Ledger Tables */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Transactions */}
        <div
          className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden animate-fade-in-up"
          style={{ animationDelay: '160ms' }}
        >
          <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18181B]">Recent Transactions</h2>
            <Link
              to="/transactions"
              className="text-xs font-medium text-[#71717A] hover:text-[#18181B] transition-colors"
            >
              View all
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-10 px-6 flex flex-col items-center text-center">
              <LedgerDoodle currency={currency} className="w-20 h-20 mb-3" />
              <p className="text-sm font-medium text-[#18181B]">No transactions logged yet</p>
              <p className="text-xs text-[#71717A] mt-1 mb-4">
                Record your first income or expense entry to start your ledger.
              </p>
              <button
                type="button"
                onClick={() => openTransactionModal(null)}
                className="px-4 py-2 rounded-full bg-[#18181B] text-white text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all"
              >
                + Log Transaction
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA]">
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Name
                    </th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Group
                    </th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Date
                    </th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A] text-right">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {recentTransactions.map((tx) => {
                    const isIncome = tx.transactionType === 'INCOME';
                    const dotColor = groupColorMap.get(tx.expenseGroupId) || '#71717A';
                    return (
                      <tr key={tx.id} className="hover:bg-[#FAFAFA] transition-colors duration-150">
                        <td className="py-3 px-4 text-sm font-medium text-[#18181B]">
                          <div>{tx.name}</div>
                          {tx.description && (
                            <div className="text-xs font-normal text-[#71717A] truncate max-w-[220px]">
                              {tx.description}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-medium text-[#18181B] whitespace-nowrap">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: dotColor }}
                            />
                            {tx.expenseGroupName}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-[#71717A] whitespace-nowrap">
                          {formatIsoDate(tx.createdAt)}
                        </td>
                        <td
                          className={`py-3 px-4 text-sm font-medium tabular-nums text-right whitespace-nowrap ${
                            isIncome ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatAmount(tx.amount, currency, {
                            signed: true,
                            positive: isIncome,
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pending Credits */}
        <div
          className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden animate-fade-in-up"
          style={{ animationDelay: '220ms' }}
        >
          <div className="px-5 py-4 border-b border-[#E4E4E7] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18181B]">Pending Credits</h2>
            <Link
              to="/credits"
              className="text-xs font-medium text-[#71717A] hover:text-[#18181B] transition-colors"
            >
              Manage
            </Link>
          </div>

          {pendingCredits.length === 0 ? (
            <div className="py-10 px-6 flex flex-col items-center text-center">
              <p className="text-sm font-medium text-[#18181B]">All settled up</p>
              <p className="text-xs text-[#71717A] mt-1 mb-4">
                No pending credits or open splits right now.
              </p>
              <button
                type="button"
                onClick={() => openCreditModal(null)}
                className="px-4 py-2 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] hover:bg-[#FAFAFA] active:scale-[0.98] transition-all"
              >
                + Add Credit
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA]">
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Person
                    </th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Direction
                    </th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A] text-right">
                      Amount
                    </th>
                    <th className="py-2.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#71717A] text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {pendingCredits.map((credit) => {
                    const isReceive = credit.creditType === 'TORECIVE';
                    return (
                      <tr
                        key={credit.id}
                        className="hover:bg-[#FAFAFA] transition-colors duration-150"
                      >
                        <td className="py-3 px-4">
                          <div className="text-sm font-medium text-[#18181B]">
                            {credit.personName}
                          </div>
                          {credit.description && (
                            <div className="text-xs text-[#71717A] truncate max-w-[140px]">
                              {credit.description}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-semibold tracking-wider uppercase ${
                              isReceive ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {isReceive ? 'TO RECEIVE' : 'TO PAY'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm font-medium tabular-nums text-[#18181B] text-right whitespace-nowrap">
                          {formatAmount(credit.amount, currency)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={settlingId === credit.id}
                            onClick={() => handleSettle(credit.id)}
                            className="px-3 py-1 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5] active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
                          >
                            {settlingId === credit.id ? '...' : 'Settle'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
