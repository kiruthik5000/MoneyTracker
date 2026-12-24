import type { ComponentProps, ReactNode } from 'react';
import { GlassSelect, type GlassSelectProps } from './liquid-glass/glass-select';

const fieldSizes = { sm: 'h-8', md: 'h-10', lg: 'h-12' };

type LedgerInputProps = Omit<ComponentProps<'input'>, 'size' | 'prefix'> & {
  size?: keyof typeof fieldSizes;
  prefix?: ReactNode;
  onValueChange?: (value: string) => void;
};

export function LedgerInput({
  className = 'w-full',
  size = 'md',
  prefix,
  onChange,
  onValueChange,
  ...props
}: LedgerInputProps) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      {prefix && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
          {prefix}
        </span>
      )}
      <input
        className={`ledger-field ${fieldSizes[size]} ${prefix ? 'pl-9' : ''}`}
        onChange={(event) => {
          onChange?.(event);
          onValueChange?.(event.currentTarget.value);
        }}
        {...props}
      />
    </div>
  );
}

type LedgerSelectProps = Pick<GlassSelectProps, 'label' | 'options' | 'placeholder'> & {
  hideLabel?: boolean;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

export function LedgerSelect({
  label,
  hideLabel,
  value,
  onValueChange,
  options,
  placeholder,
  className = '',
}: LedgerSelectProps) {
  return (
    <GlassSelect
      label={hideLabel ? <span className="sr-only">{label}</span> : label}
      value={value || null}
      onValueChange={(next) => onValueChange(next ?? '')}
      options={options}
      placeholder={placeholder}
      disabled={options.length === 0}
      className={`min-w-0 w-full! [&_button>span]:truncate ${hideLabel ? 'gap-0!' : ''} ${className}`}
    />
  );
}

export function LedgerTextarea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea className={`ledger-field min-h-20 resize-y py-2.5 ${className}`} {...props} />;
}
