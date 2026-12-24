import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Pencil, Search, Trash2, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { LedgerInput, LedgerSelect } from '@/components/LedgerFields';
import { GlassMenu, GlassMenuCheckboxItem, GlassMenuContent, GlassMenuItem, GlassMenuTrigger } from '@/components/liquid-glass/glass-menu';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { transactionsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import {
  formatAmount,
  formatTimeOnly,
  toLocalDateKey,
} from '../utils/format';
import { LoadingScreen } from '../components/LoadingScreen';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type {
  PageResponse,
  SortDirection,
  TransactionResponse,
  TransactionSortField,
  TransactionType,
} from '../types/api';

type FilterTab = 'ALL' | TransactionType;
type SortKey = 'createdAt_desc' | 'createdAt_asc' | 'amount_desc' | 'amount_asc' | 'name_asc';

const PAGE_SIZE = 20;
const TRANSACTION_TYPES = [
  { value: 'ALL', label: 'All' },
  { value: 'INCOME', label: 'Income' },
  { value: 'EXPENSE', label: 'Expense' },
];

const SORT_OPTIONS: { key: SortKey; label: string; sortBy: TransactionSortField; sortDir: SortDirection }[] = [
  { key: 'createdAt_desc', label: 'Date (Newest)', sortBy: 'createdAt', sortDir: 'desc' },
  { key: 'createdAt_asc', label: 'Date (Oldest)', sortBy: 'createdAt', sortDir: 'asc' },
  { key: 'amount_desc', label: 'Amount (High → Low)', sortBy: 'amount', sortDir: 'desc' },
  { key: 'amount_asc', label: 'Amount (Low → High)', sortBy: 'amount', sortDir: 'asc' },
  { key: 'name_asc', label: 'Name (A → Z)', sortBy: 'name', sortDir: 'asc' },
];

function formatDayHeaderShort(dateKey: string): string {
  if (!dateKey) return 'Unknown Date';
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTimeShort(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${datePart} · ${formatTimeOnly(iso)}`;
}

export function TransactionsPage() {
  const { user } = useAuth();
  const {
    expenseGroups,
    expenseTypes,
    refreshVersion,
    openTransactionModal,
    notifyDataChanged,
  } = useLedger();

  const currency = user?.defaultCurrency || 'USD';
  const [searchParams, setSearchParams] = useSearchParams();

  // Derive active state from URL search params (single source of truth)
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';
  const typeParam = searchParams.get('type');
  const activeType: FilterTab =
    typeParam === 'INCOME' || typeParam === 'EXPENSE' ? typeParam : 'ALL';
  const tagsParam = searchParams.get('tags') ?? '';
  const selectedTagIds = useMemo(
    () =>
      tagsParam
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0),
    [tagsParam],
  );
  const urlSearch = searchParams.get('search') ?? '';
  const sortByParam = searchParams.get('sortBy');
  const sortBy: TransactionSortField =
    sortByParam === 'amount' || sortByParam === 'name' ? sortByParam : 'createdAt';
  const sortDirParam = searchParams.get('sortDir');
  const sortDir: SortDirection = sortDirParam === 'asc' ? 'asc' : 'desc';
  const pageParam = Number(searchParams.get('page') ?? '0');
  const page = Number.isFinite(pageParam) && pageParam >= 0 ? pageParam : 0;

  // Local draft inputs for date range & debounced search
  const [draftFrom, setDraftFrom] = useState(startDate);
  const [draftTo, setDraftTo] = useState(endDate);
  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setDraftFrom(startDate);
    setDraftTo(endDate);
  }, [startDate, endDate]);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Server data state
  const [pageData, setPageData] = useState<PageResponse<TransactionResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Delete dialog
  const [deletingTx, setDeletingTx] = useState<TransactionResponse | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Helper to update URL params and reset page=0 when filters change
  const updateParams = useCallback(
    (mutator: (next: URLSearchParams) => void, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          mutator(next);
          if (resetPage) {
            next.set('page', '0');
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // Debounce search input by 300ms -> updates URL param
  useEffect(() => {
    if (searchInput === urlSearch) return;
    const timer = window.setTimeout(() => {
      updateParams((next) => {
        const trimmed = searchInput.trim();
        if (trimmed) {
          next.set('search', trimmed);
        } else {
          next.delete('search');
        }
      }, true);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, urlSearch, updateParams]);

  // Fetch transactions from server whenever URL params or refreshVersion change
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    transactionsApi
      .query(
        {
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          type: activeType === 'ALL' ? undefined : activeType,
          tags: selectedTagIds.length > 0 ? selectedTagIds : undefined,
          search: urlSearch || undefined,
          sortBy,
          sortDir,
          page,
          size: PAGE_SIZE,
        },
        controller.signal,
      )
      .then((res) => {
        setPageData(res);
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(getErrorMessage(err, 'Failed to load transactions.'));
        setLoading(false);
      });

    return () => controller.abort();
  }, [startDate, endDate, activeType, selectedTagIds, urlSearch, sortBy, sortDir, page, refreshVersion]);

  const groupColorMap = useMemo(() => {
    const map = new Map<number, string>();
    expenseGroups.forEach((g) => {
      if (g.colour) map.set(g.id, g.colour);
    });
    return map;
  }, [expenseGroups]);

  const tagMap = useMemo(() => {
    const map = new Map<number, string>();
    expenseTypes.forEach((t) => map.set(t.id, t.tagName));
    return map;
  }, [expenseTypes]);

  const currentSortKey: SortKey = useMemo(() => {
    const found = SORT_OPTIONS.find((o) => o.sortBy === sortBy && o.sortDir === sortDir);
    return found ? found.key : 'createdAt_desc';
  }, [sortBy, sortDir]);

  const content = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 0;

  // Group current page items by local calendar date ONLY when sortBy === 'createdAt'
  const dailyGroups = useMemo(() => {
    if (sortBy !== 'createdAt') return [];
    const groups: { dateKey: string; items: TransactionResponse[]; subtotal: number }[] = [];
    const map = new Map<string, { dateKey: string; items: TransactionResponse[]; subtotal: number }>();

    for (const tx of content) {
      const dateKey = toLocalDateKey(tx.createdAt);
      let group = map.get(dateKey);
      if (!group) {
        group = { dateKey, items: [], subtotal: 0 };
        map.set(dateKey, group);
        groups.push(group);
      }
      group.items.push(tx);
      group.subtotal += tx.transactionType === 'INCOME' ? tx.amount : -tx.amount;
    }
    return groups;
  }, [content, sortBy]);

  const handleToggleTag = (tagId: number) => {
    const exists = selectedTagIds.includes(tagId);
    const nextIds = exists
      ? selectedTagIds.filter((id) => id !== tagId)
      : [...selectedTagIds, tagId];
    updateParams((next) => {
      if (nextIds.length > 0) {
        next.set('tags', nextIds.join(','));
      } else {
        next.delete('tags');
      }
    }, true);
  };

  const handleApplyDates = () => {
    updateParams((next) => {
      if (draftFrom) next.set('startDate', draftFrom);
      else next.delete('startDate');
      if (draftTo) next.set('endDate', draftTo);
      else next.delete('endDate');
    }, true);
  };

  const handleResetDates = () => {
    setDraftFrom('');
    setDraftTo('');
    updateParams((next) => {
      next.delete('startDate');
      next.delete('endDate');
    }, true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await transactionsApi.delete(deletingTx.id);
      setDeletingTx(null);
      notifyDataChanged();
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Failed to delete transaction.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const renderTransaction = (tx: TransactionResponse, grouped: boolean) => {
    const isIncome = tx.transactionType === 'INCOME';
    const dotColor = groupColorMap.get(tx.expenseGroupId) || '#71717A';

    return (
      <div
        key={tx.id}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 hover:bg-[#FAFAFA] lg:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto_auto] lg:px-5"
      >
        <div className="min-w-0">
          <p className="break-words text-sm font-medium text-[#18181B]">{tx.name}</p>
          {tx.description && <p className="break-words text-xs text-[#71717A]">{tx.description}</p>}
          <p className="mt-0.5 text-xs tabular-nums text-[#71717A]">
            {grouped ? formatTimeOnly(tx.createdAt) : formatDateTimeShort(tx.createdAt)}
          </p>
        </div>

        <div className="col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-2 lg:col-start-auto lg:row-start-auto">
          <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-xs text-[#71717A]">
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
            <span className="truncate">{tx.expenseGroupName}</span>
          </span>
          {tx.expenseTypeName && (
            <span className="max-w-full truncate rounded-full border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-0.5 text-[11px] text-[#18181B]">
              {tx.expenseTypeName}
            </span>
          )}
        </div>

        <span
          className={`col-start-2 row-start-1 text-right text-sm font-semibold tabular-nums lg:col-start-auto lg:row-start-auto lg:min-w-24 ${
            isIncome ? 'text-[#15803D]' : 'text-[#B91C1C]'
          }`}
        >
          {formatAmount(tx.amount, currency, { signed: true, positive: isIncome })}
        </span>

        <GlassButtonGroup
          aria-label={`Actions for ${tx.name}`}
          size="sm"
          material="tinted"
          className="justify-self-end"
        >
          <GlassButtonGroupItem
            type="button"
            aria-label="Edit transaction"
            onClick={() => openTransactionModal(tx)}
            className="px-0"
          >
            <Pencil />
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            type="button"
            aria-label="Delete transaction"
            onClick={() => {
              setDeleteError(null);
              setDeletingTx(tx);
            }}
            className="px-0"
          >
            <Trash2 />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>
    );
  };

  const startItem = totalElements === 0 ? 0 : page * PAGE_SIZE + 1;
  const endItem = Math.min((page + 1) * PAGE_SIZE, totalElements);

  return (
    <div className="ledger-stack">
      <section
        aria-label="Transaction filters"
        className="ledger-panel ledger-inset space-y-4 py-4"
      >
        <div className="grid min-w-0 items-center gap-3 xl:grid-cols-[auto_minmax(0,1fr)_11rem]">
          <GlassTabs
            aria-label="Transaction type"
            size="lg"
            className="w-full sm:w-fit [&_button]:flex-1"
            options={TRANSACTION_TYPES}
            value={activeType}
            onValueChange={(type) => updateParams((next) => {
              if (type === 'ALL') next.delete('type');
              else next.set('type', type);
            })}
          />

          <LedgerInput
            aria-label="Search transactions by name or description"
            type="search"
            size="lg"
            value={searchInput}
            onValueChange={setSearchInput}
            placeholder="Search name or description"
            prefix={<Search className="size-4" />}
          />

          <LedgerSelect
            label="Sort transactions by"
            hideLabel
            size="lg"
            value={currentSortKey}
            options={SORT_OPTIONS.map(({ key, label }) => ({ value: key, label }))}
            onValueChange={(key) => {
              const option = SORT_OPTIONS.find((item) => item.key === key);
              if (!option) return;
              updateParams((next) => {
                next.set('sortBy', option.sortBy);
                next.set('sortDir', option.sortDir);
              });
            }}
          />
        </div>

        <div className="grid items-end gap-2.5 border-t border-border pt-4 md:grid-cols-[minmax(0,20.5rem)_minmax(0,1fr)]">
          <form
            id="transaction-dates"
            className="grid min-w-0 grid-cols-2 gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              handleApplyDates();
            }}
          >
            <div className="min-w-0">
              <label htmlFor="transactions-from" className="mb-1 block text-xs font-medium text-[#71717A]">From</label>
              <LedgerInput
                id="transactions-from"
                type="date"
                size="lg"
                value={draftFrom}
                onValueChange={setDraftFrom}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="transactions-to" className="mb-1 block text-xs font-medium text-[#71717A]">To</label>
              <LedgerInput
                id="transactions-to"
                type="date"
                size="lg"
                value={draftTo}
                onValueChange={setDraftTo}
              />
            </div>
          </form>

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <GlassButton size="lg" type="submit" form="transaction-dates" material="tinted" className="bg-ink !px-3 text-white sm:!px-5">
                Apply dates
              </GlassButton>
              {(startDate || endDate || draftFrom || draftTo) && (
                <GlassButton size="lg" type="button" material="tinted" className="border border-border bg-surface !px-3 text-ink" onClick={handleResetDates}>
                  Reset
                </GlassButton>
              )}
            </div>
            <GlassMenu>
              <GlassMenuTrigger aria-label="Filter by tags" className="justify-center border-border bg-surface !px-3 sm:!px-5">
                {activeType === 'INCOME' ? 'Income tags' : 'Tags'}
                {selectedTagIds.length > 0 && (
                  <span className="tabular-nums">({selectedTagIds.length})</span>
                )}
              </GlassMenuTrigger>
              <GlassMenuContent side="bottom" align="start" className="max-h-64 min-w-48 overflow-y-auto">
                {expenseTypes.length === 0 ? (
                  <GlassMenuItem disabled>No tags available</GlassMenuItem>
                ) : expenseTypes.map((tag) => (
                  <GlassMenuCheckboxItem
                    key={tag.id}
                    value={String(tag.id)}
                    checked={selectedTagIds.includes(tag.id)}
                    onCheckedChange={() => handleToggleTag(tag.id)}
                  >
                    {tag.tagName}
                  </GlassMenuCheckboxItem>
                ))}
              </GlassMenuContent>
            </GlassMenu>
          </div>
        </div>

        {selectedTagIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedTagIds.map((id) => {
              const name = tagMap.get(id) ?? `Tag #${id}`;
              return (
                <GlassButton
                  key={id}
                  type="button"
                  size="sm"
                  material="tinted"
                  onClick={() => handleToggleTag(id)}
                  aria-label={`Remove ${name} filter`}
                  icon={<X />}
                >
                  {name}
                </GlassButton>
              );
            })}
          </div>
        )}
      </section>

      {/* Error Banner */}
      {error && (
        <div role="alert" className="rounded-2xl border border-border bg-white px-4 py-3 text-xs text-ink">
          {error}
        </div>
      )}

      {/* 2. LEDGER CONTENT */}
      {loading && !pageData ? (
        <LoadingScreen fullScreen={false} message="Loading transactions..." />
      ) : content.length === 0 ? (
        <div className="ledger-panel ledger-inset space-y-3 py-10 text-center">
          <p className="text-sm font-medium text-[#18181B]">No transactions found</p>
          <p className="text-xs text-[#71717A]">
            Try adjusting your filters or log a new transaction.
          </p>
          {(startDate || endDate || activeType !== 'ALL' || selectedTagIds.length > 0 || urlSearch) && (
            <GlassButton
              type="button"
              onClick={() => {
                setDraftFrom('');
                setDraftTo('');
                setSearchInput('');
                setSearchParams(new URLSearchParams(), { replace: true });
              }}
              material="tinted"
              className="mt-1"
            >
              Clear all filters
            </GlassButton>
          )}
        </div>
      ) : sortBy === 'createdAt' ? (
        /* DAILY GROUPED LEDGER */
        <div
          className={`grid gap-3 transition-opacity duration-200 sm:gap-4 ${
            loading ? 'opacity-60 pointer-events-none' : 'opacity-100'
          }`}
        >
          {dailyGroups.map((group, idx) => (
            <div
              key={group.dateKey}
              style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
              className="ledger-panel overflow-hidden animate-fade-in-up"
            >
              {/* Day Section Header */}
              <div className="ledger-inset flex items-center justify-between gap-3 border-b border-border bg-canvas py-3">
                <span className="text-xs font-semibold uppercase tracking-wider tabular-nums text-[#18181B]">
                  {formatDayHeaderShort(group.dateKey)}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    group.subtotal >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {formatAmount(group.subtotal, currency, {
                    signed: true,
                    positive: group.subtotal >= 0,
                  })}
                </span>
              </div>

              {/* Day Rows */}
              <div className="divide-y divide-[#E4E4E7]">
                {group.items.map((tx) => renderTransaction(tx, true))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* FLAT SORTED TABLE (when sortBy is amount or name) */
        <div
          className={`ledger-panel overflow-hidden animate-fade-in-up transition-opacity duration-200 ${
            loading ? 'opacity-60 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="divide-y divide-[#E4E4E7]">
            {content.map((tx) => renderTransaction(tx, false))}
          </div>
        </div>
      )}

      {/* 3. PAGINATION FOOTER */}
      <div className="ledger-panel ledger-inset flex flex-wrap items-center justify-between gap-3 py-3">
        <span className="text-xs text-[#71717A] tabular-nums">
          {totalElements === 0
            ? 'Showing 0 transactions'
            : `Showing ${startItem}–${endItem} of ${totalElements} transactions`}
        </span>

        <div className="flex items-center gap-2">
          <GlassButton
            type="button"
            disabled={page <= 0 || loading}
            onClick={() => updateParams((next) => next.set('page', String(page - 1)), false)}
            material="tinted"
          >
            Previous
          </GlassButton>
          <GlassButton
            type="button"
            disabled={page + 1 >= totalPages || loading}
            onClick={() => updateParams((next) => next.set('page', String(page + 1)), false)}
            material="tinted"
          >
            Next
          </GlassButton>
        </div>
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        title="Delete Transaction"
        message={
          deletingTx
            ? `Are you sure you want to delete "${deletingTx.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        isLoading={deleteLoading}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeletingTx(null);
          setDeleteError(null);
        }}
      />
    </div>
  );
}
