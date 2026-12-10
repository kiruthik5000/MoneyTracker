import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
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
  const navigate = useNavigate();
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

  const groupName = groupInfo?.name || groupTransactions[0]?.expenseGroupName || 'Expense Group';
  const groupColor = groupInfo?.colour || '#71717A';

  if (loading) {
    return <LoadingScreen message="Loading group transactions..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/analytics')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E4E4E7] bg-white text-xs font-medium text-[#18181B] hover:bg-[#FAFAFA] active:scale-[0.98] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Analytics
          </button>
          <div className="flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: groupColor }}
            />
            <h1 className="text-lg font-semibold text-[#18181B]">{groupName}</h1>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums">
          <span className="text-[#71717A]">
            {groupTransactions.length}{' '}
            {groupTransactions.length === 1 ? 'transaction' : 'transactions'}
          </span>
          <span className="font-semibold text-[#B91C1C] text-sm">
            -{formatAmount(totalSpend, currency)}
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden">
        {groupTransactions.length === 0 ? (
          <div className="py-16 px-6 text-center text-xs text-[#71717A]">
            No expense transactions found for this group in the selected date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E4E7] text-[11px] uppercase tracking-wider text-[#71717A]">
                  <th className="py-3.5 px-6 font-medium">Date</th>
                  <th className="py-3.5 px-4 font-medium">Description</th>
                  <th className="py-3.5 px-4 font-medium">Tag</th>
                  <th className="py-3.5 px-6 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7] text-xs">
                {groupTransactions.map((tx) => {
                  const dateKey = toLocalDateKey(tx.createdAt);
                  return (
                    <tr key={tx.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="py-3.5 px-6 text-[#71717A] tabular-nums whitespace-nowrap">
                        {dateKey ? formatShortMonthDay(dateKey) : '—'}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#18181B]">
                        {tx.description || tx.expenseTypeName}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F4F4F5] text-[#18181B] text-[11px] font-medium">
                          {tx.expenseTypeName}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right font-semibold text-[#B91C1C] tabular-nums whitespace-nowrap">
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
