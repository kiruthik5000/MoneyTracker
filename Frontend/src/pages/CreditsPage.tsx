import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { creditsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { formatAmount, sortByNewest } from '../utils/format';
import { LoadingScreen } from '../components/LoadingScreen';
import { ConfirmDialog } from '../components/ConfirmDialog';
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

  const renderSettleButton = (row: CreditResponse) => (
    <GlassButton
      type="button"
      size="sm"
      material="tinted"
      disabled={settlingId === row.id}
      onClick={() => handleSettle(row.id)}
    >
      {settlingId === row.id ? 'Settling...' : 'Mark Settled'}
    </GlassButton>
  );

  const renderRowActions = (row: CreditResponse) => (
    <GlassButtonGroup aria-label={`Actions for ${row.personName}`} size="sm" material="tinted">
      <GlassButtonGroupItem
        type="button"
        onClick={() => openCreditModal(row)}
        aria-label={`Edit credit with ${row.personName}`}
        className="px-0"
      >
        <Pencil />
      </GlassButtonGroupItem>
      <GlassButtonGroupItem
        type="button"
        onClick={() => {
          setDeleteError(null);
          setDeletingCredit(row);
        }}
        aria-label={`Delete credit with ${row.personName}`}
        className="px-0"
      >
        <Trash2 />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
  );

  if (loading) {
    return <LoadingScreen fullScreen={false} message="Loading credits..." />;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3 text-xs text-ink"
        >
          <span>{error}</span>
          <GlassButton
            type="button"
            onClick={fetchCredits}
            size="sm"
            material="tinted"
          >
            Retry
          </GlassButton>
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
        <GlassTabs
          aria-label="Filter by credit type"
          value={typeFilter}
          size="lg"
          onValueChange={(value) => {
            if (value === 'ALL' || value === 'TORECIVE' || value === 'TOPAY') setTypeFilter(value);
          }}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'TORECIVE', label: 'To Receive' },
            { value: 'TOPAY', label: 'To Pay' },
          ]}
          className="self-start"
        />

        <div className="flex flex-wrap items-center gap-2">
          <GlassSelect
            label={<span className="sr-only">Filter by person</span>}
            value={personFilter}
            onValueChange={(value) => setPersonFilter(value ?? 'ALL')}
            options={[
              { value: 'ALL', label: 'All People' },
              ...people.map((person) => ({ value: String(person.id), label: person.person })),
            ]}
            className="w-full gap-0! sm:w-40"
          />

          <GlassButton
            type="button"
            size="lg"
            onClick={() => openCreditModal(null)}
            material="tinted"
            className="bg-[#18181B] text-white"
            icon={<Plus />}
            iconPosition="start"
          >
            Record Credit
          </GlassButton>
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
                          <div className="inline-flex items-center justify-end gap-2">
                            {!row.settled && renderSettleButton(row)}
                            {renderRowActions(row)}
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
                      <div className="flex flex-wrap items-center gap-2">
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
                          renderSettleButton(row)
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
                      <div className="mt-2 flex items-center justify-end">
                        {renderRowActions(row)}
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
