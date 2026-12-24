import type { ComponentProps } from 'react';
import { GlassInput, type GlassInputProps } from './liquid-glass/glass-input';
import { GlassLayer } from './liquid-glass/glass-layer';
import { GlassSelect, type GlassSelectProps } from './liquid-glass/glass-select';

export function LedgerInput({
  className = 'w-full',
  clearable = false,
  ...props
}: GlassInputProps) {
  return (
    <GlassInput
      material="tinted"
      className={`border border-border bg-white text-ink has-[input:focus-visible]:outline-2 ${className}`}
      clearable={clearable}
      {...props}
    />
  );
}

type LedgerSelectProps = Omit<GlassSelectProps, 'onValueChange'> & {
  onValueChange: (value: string) => void;
};

export function LedgerSelect({
  className = 'w-full',
  onValueChange,
  ...props
}: LedgerSelectProps) {
  return (
    <GlassSelect
      className={className}
      onValueChange={(value) => onValueChange(value ?? '')}
      {...props}
    />
  );
}

export function LedgerTextarea(props: Omit<ComponentProps<'textarea'>, 'className'>) {
  return (
    <div data-glass-host className="relative rounded-2xl border border-border bg-surface focus-within:outline-2 focus-within:outline-ink">
      <GlassLayer material="tinted" swell={false} />
      <textarea
        className="relative block w-full resize-y rounded-2xl bg-transparent px-4 py-2.5 text-sm outline-none"
        {...props}
      />
    </div>
  );
}
