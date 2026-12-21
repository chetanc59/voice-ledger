import { CircleAlert, LoaderCircle, Mic, Square } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import styles from './MicButton.module.scss';

export type MicState = 'idle' | 'recording' | 'processing' | 'error';

export interface MicButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-pressed'
> {
  state?: MicState;
  /** Visible caption and accessible name for each state. */
  labels: Record<MicState, string>;
  size?: 'md' | 'lg';
  /** Hide the caption under the button (the accessible name stays). */
  hideCaption?: boolean;
}

const ICONS = {
  idle: Mic,
  recording: Square,
  processing: LoaderCircle,
  error: CircleAlert,
} as const;

/** Large push-to-talk button. Visual states only; recording is wired up in a later phase. */
export const MicButton = forwardRef<HTMLButtonElement, MicButtonProps>(function MicButton(
  {
    state = 'idle',
    labels,
    size = 'lg',
    hideCaption,
    type = 'button',
    className,
    disabled,
    ...rest
  },
  ref,
) {
  const Icon = ICONS[state];
  const processing = state === 'processing';

  return (
    <div className={cn(styles.wrapper, className)}>
      <button
        ref={ref}
        type={type}
        className={styles.button}
        data-state={state}
        data-size={size}
        aria-pressed={state === 'recording'}
        aria-busy={processing || undefined}
        aria-label={labels[state]}
        disabled={disabled || processing}
        {...rest}
      >
        <Icon className={styles.icon} aria-hidden />
      </button>
      {!hideCaption && (
        <span className={styles.caption} data-state={state} aria-hidden>
          {labels[state]}
        </span>
      )}
    </div>
  );
});
