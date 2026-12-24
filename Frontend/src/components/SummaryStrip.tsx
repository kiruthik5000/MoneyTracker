type LedgerMetric = {
  label: string;
  value: string;
  tone?: 'income' | 'expense';
};

export function SummaryStrip({ label, title, items }: {
  label: string;
  title?: string;
  items: readonly LedgerMetric[];
}) {
  return (
    <section aria-label={label} className="ledger-panel overflow-hidden animate-fade-in-up">
      {title && <h2 className="ledger-panel-heading text-sm font-semibold">{title}</h2>}
      <dl className={`grid gap-px bg-border ${items.length === 4 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-3'}`}>
        {items.map(({ label: name, value, tone }) => (
          <div key={name} className="flex min-w-0 flex-col justify-between gap-2 bg-surface px-2.5 py-3.5 sm:px-5 sm:py-5">
            <dt className="text-xs leading-snug font-medium text-muted">{name}</dt>
            <dd className={`text-base leading-tight font-semibold tabular-nums [overflow-wrap:anywhere] sm:text-xl ${tone === 'income'
              ? 'text-income'
              : tone === 'expense' ? 'text-expense' : 'text-ink'}`}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
