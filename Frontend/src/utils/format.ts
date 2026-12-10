const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  INR: '₹',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
  SGD: 'S$',
};

export function getCurrencySymbol(currency?: string): string {
  const code = (currency || 'USD').toUpperCase();
  return CURRENCY_SYMBOLS[code] ?? `${code} `;
}

export function formatAmount(
  amount: number,
  currency: string = 'USD',
  options?: { signed?: boolean; positive?: boolean }
): string {
  const code = (currency || 'USD').toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  const absVal = Math.abs(Number.isFinite(amount) ? amount : 0);

  let formattedNumber: string;
  try {
    formattedNumber = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(absVal);
  } catch {
    formattedNumber = `${getCurrencySymbol(code)}${absVal.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  if (options?.signed) {
    const isPos = options.positive !== undefined ? options.positive : amount >= 0;
    return `${isPos ? '+' : '-'}${formattedNumber}`;
  }

  if (amount < 0) {
    return `-${formattedNumber}`;
  }

  return formattedNumber;
}

export function toLocalDateKey(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateToKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatFullDayHeader(dateKey: string): string {
  if (!dateKey) return 'Unknown Date';
  const date = parseDateKey(dateKey);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortMonthDay(dateKey: string): string {
  if (!dateKey) return '';
  const date = parseDateKey(dateKey);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatTimeOnly(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatIsoDate(iso?: string): string {
  if (!iso) return '—';
  return toLocalDateKey(iso) || '—';
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getPresetDateRange(
  preset: 'today' | '7d' | 'month' | '30d' | '90d'
): { from: string; to: string } {
  const now = new Date();
  const to = formatDateToKey(now);

  if (preset === 'today') {
    return { from: to, to };
  }
  if (preset === 'month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: formatDateToKey(first), to };
  }
  const daysBack = preset === '7d' ? 6 : preset === '30d' ? 29 : 89;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysBack);
  return { from: formatDateToKey(start), to };
}

export function getInitials(name?: string): string {
  if (!name || !name.trim()) return 'MT';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sortByNewest<T extends { createdAt?: string; id?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (tB !== tA) return tB - tA;
    return (b.id ?? 0) - (a.id ?? 0);
  });
}
