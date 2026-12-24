import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { transactionsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { formatAmount, formatShortMonthDay, toLocalDateKey } from '../utils/format';
import { LoadingScreen } from '../components/LoadingScreen';
import type { TransactionResponse } from '../types/api';

export function AnalyticsGroupPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { expenseGroups, refreshVersion } = useLedger();

  const currency = user?.defaultCurrency || 'USD';
  const numericGroupId = Number(groupId);
  const fromDate = searchParams.get('from') || '';
  const toDate = searchParams.get('to') || '';

  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const groupInfo = useMemo(
    () => expenseGroups.find((g) => g.id === numericGroupId),
    [expenseGroups, numericGroupId]
  );

  const fetchTransactions = useCallback(async () => {
    setError(null);
    try {
      const txList = await transactionsApi.list();
      setTransactions(txList);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load group transactions.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions, refreshVersion]);

  const groupTransactions = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (tx.transactionType !== 'EXPENSE') return false;
        if (tx.expenseGroupId !== numericGroupId) return false;
        const dayKey = toLocalDateKey(tx.createdAt);
        if (fromDate && dayKey && dayKey < fromDate) return false;
        if (toDate && dayKey && dayKey > toDate) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [transactions, numericGroupId, fromDate, toDate]);

  const totalSpend = useMemo(
    () => groupTransactions.reduce((sum, tx) => sum + tx.amount, 0),
    [groupTransactions]
  );

  const groupName = groupTransactions[0]?.expenseGroupName || 'Expense Group';
  const groupColor = groupInfo?.colour || '#71717A';

  if (loading) {
    return <LoadingScreen fullScreen={false} message="Loading group transactions..." />;
  }

  return (
    <div className="ledger-stack">
      <div className="ledger-panel ledger-inset grid gap-4 py-4">
        <div>
          <GlassButton
            asChild
            material="tinted"
            className="border border-border bg-white text-ink"
            icon={<ArrowLeft />}
            iconPosition="start"
          >
            <Link to="/analytics">Back to Analytics</Link>
          </GlassButton>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="size-2 rounded-full shrink-0"
              style={{ backgroundColor: groupColor }}
            />
            <h2 className="text-lg font-semibold [overflow-wrap:anywhere]">{groupName}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
            <span className="text-muted">
              {groupTransactions.length}{' '}
              {groupTransactions.length === 1 ? 'transaction' : 'transactions'}
            </span>
            <span className="text-sm font-semibold text-expense">-{formatAmount(totalSpend, currency)}</span>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-border bg-white px-4 py-3 text-xs text-ink">
          {error}
        </div>
      )}

      <div className="ledger-panel overflow-hidden">
        {groupTransactions.length === 0 ? (
          <div className="py-16 px-6 text-center text-xs text-[#71717A]">
            No expense transactions found for this group in the selected date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="block w-full border-collapse text-left sm:table">
              <thead className="sr-only sm:not-sr-only sm:table-header-group">
                <tr className="border-b border-[#E4E4E7] text-[11px] uppercase tracking-wider text-[#71717A]">
                  <th className="py-3.5 px-6 font-medium">Date</th>
                  <th className="py-3.5 px-4 font-medium">Description</th>
                  <th className="py-3.5 px-4 font-medium">Tag</th>
                  <th className="py-3.5 px-6 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-border text-xs sm:table-row-group">
                {groupTransactions.map((tx) => {
                  const dateKey = toLocalDateKey(tx.createdAt);
                  return (
                    <tr key={tx.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 px-4 py-3.5 hover:bg-canvas sm:table-row sm:p-0">
                      <td className="col-start-1 row-start-2 text-muted tabular-nums whitespace-nowrap sm:px-6 sm:py-3.5">
                        {dateKey ? formatShortMonthDay(dateKey) : '—'}
                      </td>
                      <td className="col-start-1 row-start-1 text-sm font-medium [overflow-wrap:anywhere] sm:px-4 sm:py-3.5">
                        {tx.description || tx.name}
                      </td>
                      <td className="col-start-2 row-start-2 text-right sm:px-4 sm:py-3.5 sm:text-left">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F4F4F5] text-[#18181B] text-[11px] font-medium">
                          {tx.expenseTypeName}
                        </span>
                      </td>
                      <td className="col-start-2 row-start-1 text-right text-sm font-semibold text-expense tabular-nums whitespace-nowrap sm:px-6 sm:py-3.5">
                        -{formatAmount(tx.amount, currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
