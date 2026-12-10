import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, Pencil, Search, Trash2, X } from 'lucide-react';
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
import { LedgerDoodle } from '../components/LedgerDoodle';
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

  // Dropdowns
  const [tagsDropdownOpen, setTagsDropdownOpen] = useState(false);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const tagsDropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Delete dialog
  const [deletingTx, setDeletingTx] = useState<TransactionResponse | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (tagsDropdownRef.current && !tagsDropdownRef.current.contains(e.target as Node)) {
        setTagsDropdownOpen(false);
      }
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target as Node)) {
        setSortDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTagsDropdownOpen(false);
        setSortDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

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

  const startItem = totalElements === 0 ? 0 : page * PAGE_SIZE + 1;
  const endItem = Math.min((page + 1) * PAGE_SIZE, totalElements);

  return (
    <div className="space-y-4 pb-8">
      {/* 1. FILTER & SORT BAR */}
      <div className="bg-white border border-[#E4E4E7] rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Control: All | Income | Expense */}
          <div className="inline-flex items-center bg-[#F4F4F5] p-1 rounded-full border border-[#E4E4E7]">
            {(['ALL', 'INCOME', 'EXPENSE'] as FilterTab[]).map((tab) => {
              const active = activeType === tab;
              const label = tab === 'ALL' ? 'All' : tab === 'INCOME' ? 'Income' : 'Expense';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() =>
                    updateParams((next) => {
                      if (tab === 'ALL') next.delete('type');
                      else next.set('type', tab);
                    }, true)
                  }
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-150 active:scale-[0.98] ${
                    active
                      ? 'bg-[#18181B] text-white'
                      : 'text-[#71717A] hover:text-[#18181B]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or description..."
              className="w-full pl-9 pr-8 py-1.5 text-xs bg-[#FAFAFA] border border-[#E4E4E7] rounded-full text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#18181B]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#18181B]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="relative flex items-center gap-2" ref={sortDropdownRef}>
            <span className="text-xs text-[#71717A] uppercase tracking-wider font-medium">
              Sort by
            </span>
            <button
              type="button"
              onClick={() => setSortDropdownOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium bg-white border border-[#E4E4E7] rounded-full text-[#18181B] hover:bg-[#FAFAFA] transition-all duration-150 active:scale-[0.98]"
            >
              <span>
                {SORT_OPTIONS.find((o) => o.key === currentSortKey)?.label ?? 'Date (Newest)'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#71717A] transition-transform duration-150 ${
                  sortDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {sortDropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-52 bg-white border border-[#E4E4E7] rounded-2xl p-1.5 z-30">
                {SORT_OPTIONS.map((opt) => {
                  const active = opt.key === currentSortKey;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        updateParams((next) => {
                          next.set('sortBy', opt.sortBy);
                          next.set('sortDir', opt.sortDir);
                        }, true);
                        setSortDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl text-left transition-colors ${
                        active
                          ? 'bg-[#F4F4F5] font-medium text-[#18181B]'
                          : 'text-[#52525B] hover:bg-[#FAFAFA] hover:text-[#18181B]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#18181B] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Second Row: Custom Date Range & Multi-tag Selector */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E4E4E7]">
          {/* Custom Date Range */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-[#71717A] font-medium">From</label>
            <input
              type="date"
              value={draftFrom}
              onChange={(e) => setDraftFrom(e.target.value)}
              className="px-2.5 py-1 text-xs bg-[#FAFAFA] border border-[#E4E4E7] rounded-full text-[#18181B] tabular-nums focus:outline-none focus:border-[#18181B]"
            />
            <label className="text-xs text-[#71717A] font-medium">To</label>
            <input
              type="date"
              value={draftTo}
              onChange={(e) => setDraftTo(e.target.value)}
              className="px-2.5 py-1 text-xs bg-[#FAFAFA] border border-[#E4E4E7] rounded-full text-[#18181B] tabular-nums focus:outline-none focus:border-[#18181B]"
            />
            <button
              type="button"
              onClick={handleApplyDates}
              className="px-3 py-1 text-xs font-medium bg-[#18181B] text-white rounded-full hover:bg-[#27272A] transition-all duration-150 active:scale-[0.98]"
            >
              Apply
            </button>
            {(startDate || endDate || draftFrom || draftTo) && (
              <button
                type="button"
                onClick={handleResetDates}
                className="px-3 py-1 text-xs font-medium bg-white text-[#71717A] border border-[#E4E4E7] rounded-full hover:text-[#18181B] transition-all duration-150 active:scale-[0.98]"
              >
                Reset
              </button>
            )}
          </div>

          {/* Multi-tag selector dropdown */}
          <div className="relative" ref={tagsDropdownRef}>
            <button
              type="button"
              onClick={() => setTagsDropdownOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-white border border-[#E4E4E7] rounded-full text-[#18181B] hover:bg-[#FAFAFA] transition-all duration-150"
            >
              <span>{activeType === 'INCOME' ? 'Filter by Income Tags' : 'Filter by Tags'}</span>
              {selectedTagIds.length > 0 && (
                <span className="px-1.5 py-0.2 bg-[#18181B] text-white rounded-full text-[10px] tabular-nums">
                  {selectedTagIds.length}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
            </button>

            {tagsDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-56 bg-white border border-[#E4E4E7] rounded-2xl p-1.5 z-30 max-h-60 overflow-y-auto">
                {expenseTypes.length === 0 ? (
                  <p className="text-xs text-[#71717A] px-2.5 py-2">No tags available.</p>
                ) : (
                  expenseTypes.map((tag) => {
                    const selected = selectedTagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => handleToggleTag(tag.id)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-xl hover:bg-[#F4F4F5] text-left text-[#18181B]"
                      >
                        <span className="truncate">{tag.tagName}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#18181B] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Active Tag Chips */}
          {selectedTagIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedTagIds.map((id) => {
                const name = tagMap.get(id) ?? `Tag #${id}`;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleToggleTag(id)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs bg-[#FAFAFA] border border-[#E4E4E7] rounded-full text-[#18181B] hover:bg-[#F4F4F5]"
                  >
                    <span>{name}</span>
                    <X className="w-3 h-3 text-[#71717A]" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="bg-white border border-[#E4E4E7] rounded-2xl px-4 py-3 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* 2. LEDGER CONTENT */}
      {loading && !pageData ? (
        <LoadingScreen />
      ) : content.length === 0 ? (
        <div className="bg-white border border-[#E4E4E7] rounded-3xl p-10 text-center space-y-3">
          <div className="flex justify-center">
            <LedgerDoodle />
          </div>
          <p className="text-sm font-medium text-[#18181B]">No transactions found</p>
          <p className="text-xs text-[#71717A]">
            Try adjusting your filters or log a new transaction.
          </p>
          {(startDate || endDate || activeType !== 'ALL' || selectedTagIds.length > 0 || urlSearch) && (
            <button
              type="button"
              onClick={() => {
                setDraftFrom('');
                setDraftTo('');
                setSearchInput('');
                setSearchParams(new URLSearchParams(), { replace: true });
              }}
              className="mt-1 px-4 py-1.5 text-xs font-medium bg-white border border-[#E4E4E7] rounded-full text-[#18181B] hover:bg-[#FAFAFA] transition-all duration-150 active:scale-[0.98]"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : sortBy === 'createdAt' ? (
        /* DAILY GROUPED LEDGER */
        <div
          className={`space-y-4 transition-opacity duration-200 ${
            loading ? 'opacity-60 pointer-events-none' : 'opacity-100'
          }`}
        >
          {dailyGroups.map((group, idx) => (
            <div
              key={group.dateKey}
              style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
              className="bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden animate-fade-in-up"
            >
              {/* Day Section Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-[#E4E4E7] bg-[#FAFAFA]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#18181B]">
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
                {group.items.map((tx) => {
                  const isIncome = tx.transactionType === 'INCOME';
                  const dotColor = groupColorMap.get(tx.expenseGroupId) || '#71717A';
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-[#FAFAFA] transition-colors group"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <span className="font-mono text-xs text-[#71717A] tabular-nums shrink-0 w-11">
                          {formatTimeOnly(tx.createdAt)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#18181B] truncate">
                            {tx.name}
                          </p>
                          {tx.description && (
                            <p className="text-xs text-[#71717A] truncate">{tx.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#71717A]">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: dotColor }}
                            />
                            <span>{tx.expenseGroupName}</span>
                          </span>
                          <span className="px-2.5 py-0.5 text-[11px] border border-[#E4E4E7] rounded-full text-[#18181B] bg-[#FAFAFA]">
                            {tx.expenseTypeName}
                          </span>
                        </div>

                        <span
                          className={`text-sm font-semibold tabular-nums w-24 text-right ${
                            isIncome ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatAmount(tx.amount, currency, {
                            signed: true,
                            positive: isIncome,
                          })}
                        </span>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => openTransactionModal(tx)}
                            className="p-1.5 text-[#71717A] hover:text-[#18181B] rounded-full hover:bg-[#F4F4F5]"
                            aria-label="Edit transaction"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTx(tx)}
                            className="p-1.5 text-[#71717A] hover:text-[#B91C1C] rounded-full hover:bg-[#F4F4F5]"
                            aria-label="Delete transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* FLAT SORTED TABLE (when sortBy is amount or name) */
        <div
          className={`bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden animate-fade-in-up transition-opacity duration-200 ${
            loading ? 'opacity-60 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="divide-y divide-[#E4E4E7]">
            {content.map((tx) => {
              const isIncome = tx.transactionType === 'INCOME';
              const dotColor = groupColorMap.get(tx.expenseGroupId) || '#71717A';
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-[#FAFAFA] transition-colors group"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <span className="font-mono text-xs text-[#71717A] tabular-nums shrink-0 w-36">
                      {formatDateTimeShort(tx.createdAt)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#18181B] truncate">{tx.name}</p>
                      {tx.description && (
                        <p className="text-xs text-[#71717A] truncate">{tx.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#71717A]">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span>{tx.expenseGroupName}</span>
                      </span>
                      <span className="px-2.5 py-0.5 text-[11px] border border-[#E4E4E7] rounded-full text-[#18181B] bg-[#FAFAFA]">
                        {tx.expenseTypeName}
                      </span>
                    </div>

                    <span
                      className={`text-sm font-semibold tabular-nums w-24 text-right ${
                        isIncome ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatAmount(tx.amount, currency, {
                        signed: true,
                        positive: isIncome,
                      })}
                    </span>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => openTransactionModal(tx)}
                        className="p-1.5 text-[#71717A] hover:text-[#18181B] rounded-full hover:bg-[#F4F4F5]"
                        aria-label="Edit transaction"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTx(tx)}
                        className="p-1.5 text-[#71717A] hover:text-[#B91C1C] rounded-full hover:bg-[#F4F4F5]"
                        aria-label="Delete transaction"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. PAGINATION FOOTER */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E4E4E7] rounded-3xl px-5 py-3">
        <span className="text-xs text-[#71717A] tabular-nums">
          {totalElements === 0
            ? 'Showing 0 transactions'
            : `Showing ${startItem}–${endItem} of ${totalElements} transactions`}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 0 || loading}
            onClick={() => updateParams((next) => next.set('page', String(page - 1)), false)}
            className="px-3.5 py-1.5 text-xs font-medium bg-white border border-[#E4E4E7] rounded-full text-[#18181B] hover:bg-[#FAFAFA] disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.98]"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page + 1 >= totalPages || loading}
            onClick={() => updateParams((next) => next.set('page', String(page + 1)), false)}
            className="px-3.5 py-1.5 text-xs font-medium bg-white border border-[#E4E4E7] rounded-full text-[#18181B] hover:bg-[#FAFAFA] disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.98]"
          >
            Next
          </button>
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
