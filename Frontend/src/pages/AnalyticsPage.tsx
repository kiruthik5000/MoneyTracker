import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { creditsApi, transactionsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import {
  formatAmount,
  formatDateToKey,
  formatFullDayHeader,
  formatShortMonthDay,
  getInitials,
  getPresetDateRange,
  parseDateKey,
  toLocalDateKey,
} from '../utils/format';
import { LoadingScreen } from '../components/LoadingScreen';
import { LedgerDoodle } from '../components/LedgerDoodle';
import type { CreditResponse, TransactionResponse } from '../types/api';

type RangePreset = '7d' | '30d' | '90d' | 'all' | 'custom';
type TagSortField = 'tagName' | 'count' | 'share' | 'total';
type SortDir = 'asc' | 'desc';

interface DailyBucket {
  dateKey: string;
  label: string;
  income: number;
  expense: number;
}

export function AnalyticsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { expenseGroups, refreshVersion } = useLedger();

  const currency = user?.defaultCurrency || 'USD';

  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [credits, setCredits] = useState<CreditResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Date range controls (default: 30D)
  const initialRange = useMemo(() => getPresetDateRange('30d'), []);
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [fromDate, setFromDate] = useState(initialRange.from);
  const [toDate, setToDate] = useState(initialRange.to);

  // Chart hover state
  const [hoveredDay, setHoveredDay] = useState<DailyBucket | null>(null);

  // Tag table sorting
  const [tagSortField, setTagSortField] = useState<TagSortField>('total');
  const [tagSortDir, setTagSortDir] = useState<SortDir>('desc');

  const groupColorMap = useMemo(() => {
    const map = new Map<number, string>();
    expenseGroups.forEach((g) => {
      if (g.colour) map.set(g.id, g.colour);
    });
    return map;
  }, [expenseGroups]);

  const fetchAnalyticsData = useCallback(async () => {
    setError(null);
    try {
      const [txList, creditList] = await Promise.all([
        transactionsApi.list(),
        creditsApi.list(),
      ]);
      setTransactions(txList);
      setCredits(creditList);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load analytics data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData, refreshVersion]);

  const selectPreset = (next: Exclude<RangePreset, 'custom'>) => {
    setPreset(next);
    if (next === 'all') {
      setFromDate('');
      setToDate('');
      return;
    }
    const r = getPresetDateRange(next);
    setFromDate(r.from);
    setToDate(r.to);
  };

  // Filtered transactions for selected range
  const rangedTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const dayKey = toLocalDateKey(tx.createdAt);
      if (fromDate && dayKey && dayKey < fromDate) return false;
      if (toDate && dayKey && dayKey > toDate) return false;
      return true;
    });
  }, [transactions, fromDate, toDate]);

  // KPI calculations
  const kpis = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    const dateKeys: string[] = [];

    for (const tx of rangedTransactions) {
      if (tx.transactionType === 'INCOME') {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
      }
      const key = toLocalDateKey(tx.createdAt);
      if (key) dateKeys.push(key);
    }

    const savingsRate =
      totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

    let daySpan = 1;
    if (fromDate && toDate && fromDate <= toDate) {
      const diffMs = parseDateKey(toDate).getTime() - parseDateKey(fromDate).getTime();
      daySpan = Math.max(1, Math.round(diffMs / 86_400_000) + 1);
    } else if (dateKeys.length > 0) {
      const sortedKeys = [...dateKeys].sort();
      const first = sortedKeys[0];
      const last = sortedKeys[sortedKeys.length - 1];
      const diffMs = parseDateKey(last).getTime() - parseDateKey(first).getTime();
      daySpan = Math.max(1, Math.round(diffMs / 86_400_000) + 1);
    }

    const avgDailySpend = totalExpense / daySpan;

    return {
      totalIncome,
      totalExpense,
      savingsRate,
      avgDailySpend,
      daySpan,
    };
  }, [rangedTransactions, fromDate, toDate]);

  // Daily Cashflow chart buckets
  const dailySeries = useMemo(() => {
    const dayMap = new Map<string, { income: number; expense: number }>();

    for (const tx of rangedTransactions) {
      const key = toLocalDateKey(tx.createdAt);
      if (!key) continue;
      const entry = dayMap.get(key) ?? { income: 0, expense: 0 };
      if (tx.transactionType === 'INCOME') {
        entry.income += tx.amount;
      } else {
        entry.expense += tx.amount;
      }
      dayMap.set(key, entry);
    }

    // Build contiguous day axis when range <= 90 days, or active/spanned days for All Time
    const result: DailyBucket[] = [];
    if (fromDate && toDate && fromDate <= toDate) {
      const start = parseDateKey(fromDate);
      const end = parseDateKey(toDate);
      const diffDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
      if (diffDays <= 95) {
        for (let i = 0; i < diffDays; i++) {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
          const key = formatDateToKey(d);
          const vals = dayMap.get(key) ?? { income: 0, expense: 0 };
          result.push({
            dateKey: key,
            label: formatShortMonthDay(key),
            income: vals.income,
            expense: vals.expense,
          });
        }
        return result;
      }
    }

    const sortedKeys = Array.from(dayMap.keys()).sort();
    for (const key of sortedKeys) {
      const vals = dayMap.get(key)!;
      result.push({
        dateKey: key,
        label: formatShortMonthDay(key),
        income: vals.income,
        expense: vals.expense,
      });
    }
    return result;
  }, [rangedTransactions, fromDate, toDate]);

  const maxChartValue = useMemo(() => {
    let max = 0;
    for (const d of dailySeries) {
      if (d.income > max) max = d.income;
      if (d.expense > max) max = d.expense;
    }
    return max > 0 ? max : 100;
  }, [dailySeries]);

  // Spend by Expense Group (ranked highest to lowest)
  const groupBreakdown = useMemo(() => {
    const totals = new Map<
      number,
      { id: number; name: string; color: string; total: number; transactions: TransactionResponse[] }
    >();
    let totalSpend = 0;

    for (const tx of rangedTransactions) {
      if (tx.transactionType !== 'EXPENSE') continue;
      totalSpend += tx.amount;
      const existing = totals.get(tx.expenseGroupId);
      if (existing) {
        existing.total += tx.amount;
        existing.transactions.push(tx);
      } else {
        totals.set(tx.expenseGroupId, {
          id: tx.expenseGroupId,
          name: tx.expenseGroupName,
          color: groupColorMap.get(tx.expenseGroupId) || '#71717A',
          total: tx.amount,
          transactions: [tx],
        });
      }
    }

    return Array.from(totals.values())
      .sort((a, b) => b.total - a.total)
      .map((item) => ({
        ...item,
        transactions: [...item.transactions].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
        share: totalSpend > 0 ? (item.total / totalSpend) * 100 : 0,
      }));
  }, [rangedTransactions, groupColorMap]);

  // Spend by Tag (Expense Types) - sortable
  const tagBreakdown = useMemo(() => {
    const map = new Map<number, { id: number; tagName: string; count: number; total: number }>();
    let totalSpend = 0;

    for (const tx of rangedTransactions) {
      if (tx.transactionType !== 'EXPENSE') continue;
      totalSpend += tx.amount;
      const existing = map.get(tx.expenseTypeId);
      if (existing) {
        existing.count += 1;
        existing.total += tx.amount;
      } else {
        map.set(tx.expenseTypeId, {
          id: tx.expenseTypeId,
          tagName: tx.expenseTypeName,
          count: 1,
          total: tx.amount,
        });
      }
    }

    const rows = Array.from(map.values()).map((item) => ({
      ...item,
      share: totalSpend > 0 ? (item.total / totalSpend) * 100 : 0,
    }));

    return rows.sort((a, b) => {
      const mul = tagSortDir === 'asc' ? 1 : -1;
      if (tagSortField === 'tagName') {
        return a.tagName.localeCompare(b.tagName) * mul;
      }
      return (a[tagSortField] - b[tagSortField]) * mul;
    });
  }, [rangedTransactions, tagSortField, tagSortDir]);

  // Unsettled Credits by Person
  const creditsByPerson = useMemo(() => {
    const map = new Map<number, { personId: number; personName: string; net: number; openCount: number }>();

    for (const c of credits) {
      if (c.settled) continue;
      const delta = c.creditType === 'TORECIVE' ? c.amount : -c.amount;
      const existing = map.get(c.personId);
      if (existing) {
        existing.net += delta;
        existing.openCount += 1;
      } else {
        map.set(c.personId, {
          personId: c.personId,
          personName: c.personName,
          net: delta,
          openCount: 1,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
  }, [credits]);

  const toggleTagSort = (field: TagSortField) => {
    if (tagSortField === field) {
      setTagSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setTagSortField(field);
      setTagSortDir(field === 'tagName' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (field: TagSortField) => {
    if (tagSortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-[#71717A]/60" />;
    }
    return tagSortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#18181B]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#18181B]" />
    );
  };

  if (loading) {
    return <LoadingScreen fullScreen={false} currency={currency} message="Loading analytics..." />;
  }

  const labelStep = dailySeries.length > 36 ? 7 : dailySeries.length > 14 ? 4 : dailySeries.length > 8 ? 2 : 1;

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
            onClick={fetchAnalyticsData}
            className="px-3 py-1 rounded-full bg-white border border-[#FECACA] text-[#B91C1C] font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Controls */}
      <section
        aria-label="Analytics Controls"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-[#E4E4E7] rounded-3xl px-5 py-3.5 animate-fade-in-up"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Reporting Window
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-[11px] font-medium text-[#18181B] tabular-nums">
            {currency}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Presets */}
          <div className="inline-flex items-center p-1 rounded-full bg-[#FAFAFA] border border-[#E4E4E7]">
            {(
              [
                { key: '7d', label: '7D' },
                { key: '30d', label: '30D' },
                { key: '90d', label: '90D' },
                { key: 'all', label: 'All Time' },
              ] as const
            ).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => selectPreset(p.key)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                  preset === p.key
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#71717A] hover:text-[#18181B]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom From - To */}
          <div className="flex flex-wrap items-center gap-1.5">
            <label htmlFor="an-from" className="text-[11px] font-medium text-[#71717A]">
              From
            </label>
            <input
              id="an-from"
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPreset('custom');
              }}
              className="h-8 px-3 rounded-full bg-white border border-[#E4E4E7] text-xs text-[#18181B] tabular-nums focus:outline-none focus:border-[#18181B]"
            />
            <span className="text-xs text-[#71717A]">–</span>
            <label htmlFor="an-to" className="text-[11px] font-medium text-[#71717A]">
              To
            </label>
            <input
              id="an-to"
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPreset('custom');
              }}
              className="h-8 px-3 rounded-full bg-white border border-[#E4E4E7] text-xs text-[#18181B] tabular-nums focus:outline-none focus:border-[#18181B]"
            />
          </div>
        </div>
      </section>

      {/* Row 1: 4 Compact KPI Stat Cards */}
      <section
        aria-label="Analytics KPIs"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-up"
        style={{ animationDelay: '60ms' }}
      >
        <div className="bg-white border border-[#E4E4E7] rounded-3xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#71717A]">Total Income</span>
          <span className="text-xl sm:text-2xl font-semibold tabular-nums text-[#15803D]">
            {formatAmount(kpis.totalIncome, currency)}
          </span>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-3xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#71717A]">Total Expense</span>
          <span className="text-xl sm:text-2xl font-semibold tabular-nums text-[#B91C1C]">
            {formatAmount(kpis.totalExpense, currency)}
          </span>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-3xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#71717A]">Savings Rate</span>
          <span className="text-xl sm:text-2xl font-semibold tabular-nums text-[#18181B]">
            {kpis.savingsRate.toFixed(1)}%
          </span>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-3xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#71717A]">Avg. Daily Spend</span>
          <span className="text-xl sm:text-2xl font-semibold tabular-nums text-[#18181B]">
            {formatAmount(kpis.avgDailySpend, currency)}
          </span>
        </div>
      </section>

      {/* Row 2: Daily Cashflow (60%) & Spend by Expense Group (40%) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Daily Cashflow Bar Chart */}
        <div
          className="lg:col-span-7 bg-white border border-[#E4E4E7] rounded-3xl p-6 flex flex-col animate-fade-in-up"
          style={{ animationDelay: '120ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">Daily Cashflow</h2>
              <p className="text-xs text-[#71717A] mt-0.5">
                Income vs. Expense across selected period
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#71717A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#15803D]" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#B91C1C]" />
                Expense
              </span>
            </div>
          </div>

          {dailySeries.length === 0 ? (
            <div className="flex-1 py-10 flex flex-col items-center justify-center text-center">
              <LedgerDoodle currency={currency} className="w-16 h-16 mb-2" />
              <p className="text-xs text-[#71717A]">No cashflow activity in this date range.</p>
            </div>
          ) : (
            <div className="relative flex-1 flex flex-col justify-end">
              {/* Hover Tooltip */}
              <div className="h-7 mb-2 flex items-center justify-between text-xs tabular-nums">
                {hoveredDay ? (
                  <div className="inline-flex flex-wrap items-center gap-3 px-3 py-1 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-[#18181B]">
                    <span className="font-medium">{formatFullDayHeader(hoveredDay.dateKey)}</span>
                    <span className="text-[#15803D]">
                      In: {formatAmount(hoveredDay.income, currency)}
                    </span>
                    <span className="text-[#B91C1C]">
                      Out: {formatAmount(hoveredDay.expense, currency)}
                    </span>
                  </div>
                ) : (
                  <span className="text-[11px] text-[#71717A]">
                    Hover any day bar to inspect exact amounts
                  </span>
                )}
              </div>

              {/* Chart Plot Area */}
              <div className="relative h-56 flex">
                {/* Y-Axis Labels */}
                <div className="w-16 pr-2 flex flex-col justify-between text-right text-[10px] text-[#71717A] tabular-nums pb-6 select-none shrink-0">
                  <span>{formatAmount(maxChartValue, currency)}</span>
                  <span>{formatAmount(maxChartValue * 0.66, currency)}</span>
                  <span>{formatAmount(maxChartValue * 0.33, currency)}</span>
                  <span>{formatAmount(0, currency)}</span>
                </div>

                {/* Gridlines + Scrollable Bars */}
                <div className="relative flex-1 overflow-x-auto pb-1">
                  <div
                    className="relative h-full flex flex-col justify-end"
                    style={{
                      minWidth:
                        dailySeries.length > 24 ? `${dailySeries.length * 22}px` : '100%',
                    }}
                  >
                    {/* Horizontal Dashed Gridlines */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between pointer-events-none"
                    >
                      {[0, 1, 2, 3].map((tick) => (
                        <div
                          key={tick}
                          className={`w-full border-t ${
                            tick === 3 ? 'border-[#E4E4E7]' : 'border-dashed border-[#E4E4E7]'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Bars Row */}
                    <div className="relative z-10 flex items-end justify-between gap-1 h-full pt-1 pb-6">
                      {dailySeries.map((day, idx) => {
                        const incHeight = (day.income / maxChartValue) * 100;
                        const expHeight = (day.expense / maxChartValue) * 100;
                        const showLabel =
                          idx % labelStep === 0 || idx === dailySeries.length - 1;
                        const isHovered = hoveredDay?.dateKey === day.dateKey;

                        return (
                          <div
                            key={day.dateKey}
                            onMouseEnter={() => setHoveredDay(day)}
                            onMouseLeave={() => setHoveredDay(null)}
                            onFocus={() => setHoveredDay(day)}
                            tabIndex={0}
                            aria-label={`${day.label}: Income ${formatAmount(
                              day.income,
                              currency
                            )}, Expense ${formatAmount(day.expense, currency)}`}
                            className={`relative flex-1 h-full flex items-end justify-center gap-[2px] px-0.5 rounded-t-lg transition-colors focus:outline-none ${
                              isHovered ? 'bg-[#FAFAFA]' : ''
                            }`}
                          >
                            <div
                              className="w-2 sm:w-2.5 bg-[#15803D] rounded-t-xs transition-all duration-200"
                              style={{
                                height: day.income > 0 ? `${Math.max(incHeight, 2)}%` : '0%',
                              }}
                            />
                            <div
                              className="w-2 sm:w-2.5 bg-[#B91C1C] rounded-t-xs transition-all duration-200"
                              style={{
                                height: day.expense > 0 ? `${Math.max(expHeight, 2)}%` : '0%',
                              }}
                            />
                            {showLabel && (
                              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-[#71717A] tabular-nums whitespace-nowrap">
                                {day.label}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Spend by Expense Group */}
        <div
          className="lg:col-span-5 bg-white border border-[#E4E4E7] rounded-3xl p-6 flex flex-col animate-fade-in-up"
          style={{ animationDelay: '160ms' }}
        >
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-[#18181B]">Spend by Expense Group</h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Ranked highest to lowest spend · Click a group to view transactions
            </p>
          </div>

          {groupBreakdown.length === 0 ? (
            <div className="flex-1 py-10 flex items-center justify-center text-xs text-[#71717A]">
              No expenses recorded in this date range.
            </div>
          ) : (
            <div className="space-y-3">
              {groupBreakdown.map((item) => {
                const params = new URLSearchParams();
                if (fromDate) params.set('from', fromDate);
                if (toDate) params.set('to', toDate);
                const query = params.toString();
                const targetUrl = `/analytics/group/${item.id}${query ? `?${query}` : ''}`;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(targetUrl)}
                    className="w-full text-left space-y-1.5 rounded-2xl p-2 -mx-2 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[#18181B] min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                        <span className="text-[11px] text-[#71717A] font-normal shrink-0">
                          ({item.transactions.length})
                        </span>
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                        <span className="text-[#71717A]">{item.share.toFixed(1)}%</span>
                        <span className="font-semibold text-[#18181B] w-24 text-right">
                          {formatAmount(item.total, currency)}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(item.share, 2)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Row 3: Spend by Tag & Unsettled Credits by Person */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Spend by Tag (Expense Types) */}
        <div
          className="bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden animate-fade-in-up"
          style={{ animationDelay: '200ms' }}
        >
          <div className="px-6 py-4 border-b border-[#E4E4E7]">
            <h2 className="text-sm font-semibold text-[#18181B]">
              Spend by Tag (Expense Types)
            </h2>
          </div>

          {tagBreakdown.length === 0 ? (
            <div className="py-10 px-6 text-center text-xs text-[#71717A]">
              No tagged expenses in this date range.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA]">
                    <th className="py-2.5 px-5">
                      <button
                        type="button"
                        onClick={() => toggleTagSort('tagName')}
                        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#18181B]"
                      >
                        Tag {renderSortIcon('tagName')}
                      </button>
                    </th>
                    <th className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleTagSort('count')}
                        className="inline-flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#18181B]"
                      >
                        Txns {renderSortIcon('count')}
                      </button>
                    </th>
                    <th className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleTagSort('share')}
                        className="inline-flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#18181B]"
                      >
                        Share {renderSortIcon('share')}
                      </button>
                    </th>
                    <th className="py-2.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleTagSort('total')}
                        className="inline-flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#18181B]"
                      >
                        Total {renderSortIcon('total')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {tagBreakdown.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="py-3 px-5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B]">
                          {row.tagName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-[#71717A] tabular-nums">
                        {row.count}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-[#71717A] tabular-nums">
                        {row.share.toFixed(1)}%
                      </td>
                      <td className="py-3 px-5 text-right text-sm font-medium text-[#18181B] tabular-nums whitespace-nowrap">
                        {formatAmount(row.total, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Unsettled Credits by Person */}
        <div
          className="bg-white border border-[#E4E4E7] rounded-3xl overflow-hidden animate-fade-in-up"
          style={{ animationDelay: '240ms' }}
        >
          <div className="px-6 py-4 border-b border-[#E4E4E7] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18181B]">Unsettled Credits by Person</h2>
            <span className="text-xs text-[#71717A] tabular-nums">
              {creditsByPerson.length} {creditsByPerson.length === 1 ? 'person' : 'people'}
            </span>
          </div>

          {creditsByPerson.length === 0 ? (
            <div className="py-10 px-6 text-center text-xs text-[#71717A]">
              No unsettled credits across contacts.
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E4E7]">
              {creditsByPerson.map((item) => {
                const owesYou = item.net > 0;
                const balanced = item.net === 0;
                return (
                  <li
                    key={item.personId}
                    className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-center text-[11px] font-semibold text-[#18181B] shrink-0">
                        {getInitials(item.personName)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#18181B] truncate">
                          {item.personName}
                        </div>
                        <div className="text-[11px] text-[#71717A] tabular-nums">
                          {item.openCount} open {item.openCount === 1 ? 'split' : 'splits'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span
                        className={`text-[11px] font-semibold uppercase tracking-wider ${
                          balanced
                            ? 'text-[#71717A]'
                            : owesYou
                            ? 'text-[#15803D]'
                            : 'text-[#B91C1C]'
                        }`}
                      >
                        {balanced ? 'BALANCED' : owesYou ? 'OWES YOU' : 'YOU OWE'}
                      </span>
                      <span
                        className={`text-sm font-semibold tabular-nums w-24 text-right ${
                          balanced
                            ? 'text-[#71717A]'
                            : owesYou
                            ? 'text-[#15803D]'
                            : 'text-[#B91C1C]'
                        }`}
                      >
                        {formatAmount(Math.abs(item.net), currency)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
