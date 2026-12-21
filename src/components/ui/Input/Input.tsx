'use client';

import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './Input.module.scss';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  /** Visually hide the label (it stays accessible). */
  hideLabel?: boolean;
  hint?: string;
  /** Error message. Marks the field invalid and is announced. */
  error?: string;
  size?: 'md' | 'lg';
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hideLabel, hint, error, size = 'md', id, className, required, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = cn(rest['aria-describedby'], hintId, errorId) || undefined;

  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={inputId} className={cn(styles.label, hideLabel && styles.hidden)}>
        {label}
        {required && <span aria-hidden> *</span>}
      </label>
      <input
        ref={ref}
        id={inputId}
        className={styles.input}
        data-size={size}
        required={required}
        aria-invalid={error ? true : undefined}
        {...rest}
        aria-describedby={describedBy}
      />
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
