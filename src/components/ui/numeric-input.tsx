import React, { useState } from 'react';
import { cn } from '../../lib/utils';

export interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | null;
  onNumberChange?: (val: number) => void;
  onNullableChange?: (val: number | null) => void;
  fallback?: number;
  minVal?: number;
  maxVal?: number;
  integer?: boolean;
}

/**
 * Controlled numeric input preserving empty and partial decimal drafts while typing
 * so clearing or editing decimal values never snaps prematurely back to "0".
 */
export function NumericInput({
  value,
  onNumberChange,
  onNullableChange,
  fallback = 0,
  minVal = 0,
  maxVal,
  integer = false,
  className,
  onFocus,
  onBlur,
  ...rest
}: NumericInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (raw: string) => {
    if (raw.trim() === '') {
      if (onNullableChange) onNullableChange(null);
      else onNumberChange?.(fallback);
      return;
    }
    const parsed = integer ? parseInt(raw, 10) : parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    let clamped = parsed;
    if (minVal !== undefined && clamped < minVal) clamped = minVal;
    if (maxVal !== undefined && clamped > maxVal) clamped = maxVal;
    if (onNullableChange) onNullableChange(clamped);
    else onNumberChange?.(clamped);
  };

  return (
    <input
      {...rest}
      type="number"
      inputMode={integer ? 'numeric' : 'decimal'}
      value={draft !== null ? draft : value === null ? '' : String(value)}
      onFocus={(e) => {
        setDraft(value === null ? '' : String(value));
        onFocus?.(e);
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        commit(next);
      }}
      onBlur={(e) => {
        setDraft(null);
        onBlur?.(e);
      }}
      className={cn(
        'min-h-11 sm:min-h-9 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-xs font-medium font-mono-numbers text-slate-900 shadow-2xs transition-colors focus-visible:outline-none focus-visible:border-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-600/20',
        className
      )}
    />
  );
}
