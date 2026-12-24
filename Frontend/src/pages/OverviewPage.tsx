import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { creditsApi, transactionsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { formatAmount, formatShortDate, sortByNewest } from '../utils/format';
import { SummaryStrip } from '../components/SummaryStrip';
import { LoadingScreen } from '../components/LoadingScreen';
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
    return <LoadingScreen fullScreen={false} message="Loading overview..." />;
  }

  return (
    <div className="ledger-stack">
      {error && (
        <div role="alert" className="ledger-panel ledger-inset flex items-center justify-between gap-3 py-3 text-sm">
          <span>{error}</span>
          <GlassButton
            size="sm"
            material="tinted"
            onClick={fetchDashboard}
            className="shrink-0 border border-border bg-surface text-ink"
          >
            Retry
          </GlassButton>
        </div>
      )}

      <div className="grid min-w-0 gap-4 sm:gap-5 xl:grid-cols-2 xl:gap-6">
        <SummaryStrip
          label="Cashflow summary"
          title="Cashflow"
          items={[
            { label: 'Income', value: formatAmount(txSummary.totalIncome, currency), tone: 'income' },
            { label: 'Expenses', value: formatAmount(txSummary.totalExpense, currency), tone: 'expense' },
            { label: 'Net balance', value: formatAmount(txSummary.netBalance, currency, { signed: true }) },
          ]}
        />
        <SummaryStrip
          label="Open credits summary"
          title="Open credits"
          items={[
            { label: 'To receive', value: formatAmount(creditSummary.totalOwedToYou, currency), tone: 'income' },
            { label: 'To pay', value: formatAmount(creditSummary.totalOwedByYou, currency), tone: 'expense' },
            { label: 'Net position', value: formatAmount(creditSummary.netBalance, currency, { signed: true }) },
          ]}
        />
      </div>

      <div className="grid min-w-0 items-start gap-4 sm:gap-5 xl:grid-cols-2 xl:gap-6">
        <section aria-labelledby="recent-transactions" className="ledger-panel overflow-hidden animate-fade-in-up">
          <div className="ledger-panel-heading">
            <h2 id="recent-transactions" className="font-semibold">Recent transactions</h2>
            <GlassButton asChild size="sm" material="tinted" className="shrink-0 border border-border bg-surface text-ink">
              <Link to="/transactions">View all</Link>
            </GlassButton>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="ledger-inset grid justify-items-start gap-3 py-6">
              <p className="text-sm text-muted">No transactions logged yet.</p>
              <GlassButton material="tinted" onClick={() => openTransactionModal(null)} className="bg-ink text-white">
                Log Transaction
              </GlassButton>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recentTransactions.map((tx) => {
                const isIncome = tx.transactionType === 'INCOME';
                return (
                  <li key={tx.id} className="ledger-inset grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-3.5 hover:bg-canvas">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold [overflow-wrap:anywhere]">{tx.name}</p>
                      {tx.description && <p className="mt-1 text-xs text-muted [overflow-wrap:anywhere]">{tx.description}</p>}
                      <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-muted">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: groupColorMap.get(tx.expenseGroupId) || '#71717A' }} />
                          <span className="[overflow-wrap:anywhere]">{tx.expenseGroupName}</span>
                        </span>
                        <span className="tabular-nums">{formatShortDate(tx.createdAt)}</span>
                      </div>
                    </div>
                    <span className={`text-right text-sm font-semibold tabular-nums ${isIncome ? 'text-income' : 'text-expense'}`}>
                      {formatAmount(tx.amount, currency, { signed: true, positive: isIncome })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="pending-credits" className="ledger-panel overflow-hidden animate-fade-in-up">
          <div className="ledger-panel-heading">
            <h2 id="pending-credits" className="font-semibold">Pending credits</h2>
            <GlassButton asChild size="sm" material="tinted" className="shrink-0 border border-border bg-surface text-ink">
              <Link to="/credits">Manage</Link>
            </GlassButton>
          </div>

          {pendingCredits.length === 0 ? (
            <div className="ledger-inset grid justify-items-start gap-3 py-6">
              <p className="text-sm text-muted">No pending credits or open splits.</p>
              <GlassButton material="tinted" onClick={() => openCreditModal(null)} className="border border-border bg-surface text-ink">
                Add Credit
              </GlassButton>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {pendingCredits.map((credit) => {
                const isReceive = credit.creditType === 'TORECIVE';
                const tone = isReceive ? 'text-income' : 'text-expense';
                return (
                  <li key={credit.id} className="ledger-inset grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-3.5 hover:bg-canvas">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold [overflow-wrap:anywhere]">{credit.personName}</p>
                      {credit.description && <p className="mt-1 text-xs text-muted [overflow-wrap:anywhere]">{credit.description}</p>}
                      <p className={`mt-1.5 text-xs font-medium ${tone}`}>{isReceive ? 'To receive' : 'To pay'}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`text-sm font-semibold tabular-nums ${tone}`}>{formatAmount(credit.amount, currency)}</span>
                      <GlassButton
                        size="sm"
                        material="tinted"
                        disabled={settlingId === credit.id}
                        onClick={() => handleSettle(credit.id)}
                        className="border border-border bg-surface text-ink"
                      >
                        {settlingId === credit.id ? 'Settling…' : 'Settle'}
                      </GlassButton>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
