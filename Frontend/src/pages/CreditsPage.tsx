import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { creditsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { formatAmount, sortByNewest } from '../utils/format';
import { LoadingScreen } from '../components/LoadingScreen';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LedgerDoodle } from '../components/LedgerDoodle';
import type { CreditResponse, CreditSummaryResponse, CreditType } from '../types/api';

type TypeFilter = 'ALL' | CreditType;

export function CreditsPage() {
  const { user } = useAuth();
  const { people, refreshVersion, openCreditModal, notifyDataChanged } = useLedger();

  const currency = user?.defaultCurrency || 'USD';

  const [credits, setCredits] = useState<CreditResponse[]>([]);
  const [summary, setSummary] = useState<CreditSummaryResponse>({
    totalOwedByYou: 0,
    totalOwedToYou: 0,
    netBalance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [personFilter, setPersonFilter] = useState<string>('ALL');

  const [settlingId, setSettlingId] = useState<number | null>(null);
  const [deletingCredit, setDeletingCredit] = useState<CreditResponse | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchCredits = useCallback(async () => {
    setError(null);
    try {
      const [list, sum] = await Promise.all([creditsApi.list(), creditsApi.summary()]);
      setCredits(sortByNewest(list));
      setSummary(sum);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load credits and splits.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCredits();
  }, [fetchCredits, refreshVersion]);

  const filteredCredits = useMemo(() => {
    return credits.filter((c) => {
      const matchesType = typeFilter === 'ALL' || c.creditType === typeFilter;
      const matchesPerson = personFilter === 'ALL' || String(c.personId) === personFilter;
      return matchesType && matchesPerson;
    });
  }, [credits, typeFilter, personFilter]);

  const handleSettle = async (id: number) => {
    setSettlingId(id);
    setError(null);
    try {
      await creditsApi.settle(id);
      notifyDataChanged();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark credit as settled.'));
    } finally {
      setSettlingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCredit) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await creditsApi.delete(deletingCredit.id);
      setDeletingCredit(null);
      notifyDataChanged();
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Failed to delete credit.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading) {
    return <LoadingScreen fullScreen={false} currency={currency} message="Loading credits..." />;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchCredits}
            className="px-3 py-1 rounded-full bg-white border border-[#FECACA] text-[#B91C1C] font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Bar */}
      <section
        aria-label="Unsettled Credits Summary"
        className="animate-fade-in-up bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E4E4E7]">
          <div className="p-6 flex flex-col justify-between">
            <span className="text-xs font-medium text-[#71717A]">Total Owed To You</span>
            <div className="text-xl font-semibold text-[#15803D] tabular-nums mt-2">
              {formatAmount(summary.totalOwedToYou, currency)}
            </div>
          </div>
          <div className="p-6 flex flex-col justify-between">
            <span className="text-xs font-medium text-[#71717A]">Total Owed By You</span>
            <div className="text-xl font-semibold text-[#B91C1C] tabular-nums mt-2">
              {formatAmount(summary.totalOwedByYou, currency)}
            </div>
          </div>
          <div className="p-6 flex flex-col justify-between">
            <span className="text-xs font-medium text-[#71717A]">Net Balance</span>
            <div className="text-xl font-semibold text-[#18181B] tabular-nums mt-2">
              {formatAmount(summary.netBalance, currency, {
                signed: true,
                positive: summary.netBalance >= 0,
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Controls */}
      <section
        aria-label="Filter Controls"
        className="animate-fade-in-up flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ animationDelay: '70ms' }}
      >
        <div
          role="tablist"
          aria-label="Filter by credit type"
          className="inline-flex items-center p-1 rounded-full bg-white border border-[#E4E4E7] self-start"
        >
          {(
            [
              { key: 'ALL', label: 'All' },
              { key: 'TORECIVE', label: 'To Receive' },
              { key: 'TOPAY', label: 'To Pay' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={typeFilter === tab.key}
              onClick={() => setTypeFilter(tab.key)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                typeFilter === tab.key
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
          <div className="relative">
            <select
              aria-label="Filter by person"
              value={personFilter}
              onChange={(e) => setPersonFilter(e.target.value)}
              className="appearance-none bg-white border border-[#E4E4E7] rounded-full pl-4 pr-10 py-2 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#18181B] transition-colors cursor-pointer"
            >
              <option value="ALL">All People</option>
              {people.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.person}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#71717A] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>

          <button
            type="button"
            onClick={() => openCreditModal(null)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#18181B] text-white text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all duration-150"
          >
            + Record Credit
          </button>
        </div>
      </section>

      {/* Ledger Table */}
      <section
        aria-label="Credits and Splits Ledger"
        className="animate-fade-in-up bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden"
        style={{ animationDelay: '140ms' }}
      >
        {filteredCredits.length === 0 ? (
          <div className="py-12 px-6 flex flex-col items-center text-center">
            <LedgerDoodle currency={currency} className="w-20 h-20 mb-3" />
            <p className="text-sm font-semibold text-[#18181B]">No credits or splits found</p>
            <p className="text-xs text-[#71717A] mt-1">
              {typeFilter !== 'ALL' || personFilter !== 'ALL'
                ? 'No credits or splits match your current filter.'
                : 'Record a split or IOU to start tracking balances.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA]">
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Person Name
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Description
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Type
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-[#71717A] text-right">
                      Amount
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Status
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-[#71717A] text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {filteredCredits.map((row) => {
                    const isReceive = row.creditType === 'TORECIVE';
                    return (
                      <tr key={row.id} className="hover:bg-[#FAFAFA] transition-colors">
                        <td
                          className={`py-4 px-6 text-sm font-medium whitespace-nowrap ${
                            row.settled ? 'text-[#71717A] line-through' : 'text-[#18181B]'
                          }`}
                        >
                          {row.personName}
                        </td>
                        <td
                          className={`py-4 px-6 text-sm ${
                            row.settled ? 'text-[#71717A] line-through' : 'text-[#71717A]'
                          }`}
                        >
                          {row.description || '—'}
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-semibold tracking-wider uppercase ${
                              isReceive ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {isReceive ? 'TO RECEIVE' : 'TO PAY'}
                          </span>
                        </td>
                        <td
                          className={`py-4 px-6 text-sm font-medium tabular-nums text-right whitespace-nowrap ${
                            row.settled
                              ? 'text-[#71717A] line-through'
                              : isReceive
                              ? 'text-[#15803D]'
                              : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatAmount(row.amount, currency)}
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          {row.settled ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-[11px] font-medium text-[#71717A] line-through">
                              Settled
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-[#E4E4E7] text-[11px] font-medium text-[#18181B]">
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {!row.settled && (
                              <button
                                type="button"
                                disabled={settlingId === row.id}
                                onClick={() => handleSettle(row.id)}
                                className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5] active:scale-[0.98] transition-all disabled:opacity-50"
                              >
                                {settlingId === row.id ? 'Settling...' : 'Mark Settled'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openCreditModal(row)}
                              aria-label={`Edit credit with ${row.personName}`}
                              className="p-1.5 rounded-full text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingCredit(row);
                              }}
                              aria-label={`Delete credit with ${row.personName}`}
                              className="p-1.5 rounded-full text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile List */}
            <div className="md:hidden divide-y divide-[#E4E4E7]">
              {filteredCredits.map((row) => {
                const isReceive = row.creditType === 'TORECIVE';
                return (
                  <div key={row.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-medium truncate ${
                            row.settled ? 'text-[#71717A] line-through' : 'text-[#18181B]'
                          }`}
                        >
                          {row.personName}
                        </span>
                        <span
                          className={`text-[10px] font-semibold tracking-wider uppercase ${
                            isReceive ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {isReceive ? 'TO RECEIVE' : 'TO PAY'}
                        </span>
                      </div>
                      {row.description && (
                        <p className="text-xs text-[#71717A] mt-0.5 truncate">{row.description}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        {row.settled ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-[11px] text-[#71717A] line-through">
                            Settled
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={settlingId === row.id}
                            onClick={() => handleSettle(row.id)}
                            className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5] active:scale-[0.98]"
                          >
                            {settlingId === row.id ? 'Settling...' : 'Mark Settled'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-medium tabular-nums ${
                          row.settled
                            ? 'text-[#71717A] line-through'
                            : isReceive
                            ? 'text-[#15803D]'
                            : 'text-[#B91C1C]'
                        }`}
                      >
                        {formatAmount(row.amount, currency)}
                      </div>
                      <div className="mt-1.5 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openCreditModal(row)}
                          aria-label={`Edit credit with ${row.personName}`}
                          className="p-1.5 rounded-full text-[#71717A] hover:text-[#18181B]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingCredit(row);
                          }}
                          aria-label={`Delete credit with ${row.personName}`}
                          className="p-1.5 rounded-full text-[#71717A] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(deletingCredit)}
        title="Delete Credit"
        message={
          deletingCredit
            ? `Delete credit record for ${deletingCredit.personName} (${formatAmount(
                deletingCredit.amount,
                currency
              )})?`
            : ''
        }
        isLoading={deleteLoading}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingCredit(null)}
      />
    </div>
  );
}
