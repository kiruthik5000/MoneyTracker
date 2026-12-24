import { useId, type ComponentProps, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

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

type LedgerSelectProps = {
  label: ReactNode;
  hideLabel?: boolean;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  size?: keyof typeof fieldSizes;
};

export function LedgerSelect({
  label,
  hideLabel,
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  required,
  className = 'w-full',
  size = 'md',
}: LedgerSelectProps) {
  const id = useId();

  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-medium'}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className={`ledger-field ${fieldSizes[size]} appearance-none pr-9`}
          value={value}
          onChange={(event) => onValueChange(event.currentTarget.value)}
          disabled={disabled}
          required={required}
        >
          {placeholder && <option value="" disabled>{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}

export function LedgerTextarea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea className={`ledger-field min-h-20 resize-y py-2.5 ${className}`} {...props} />;
}
