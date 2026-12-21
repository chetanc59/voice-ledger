import { Check, X } from 'lucide-react';
import { useId } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stack } from '@/components/ui/Stack';
import { Heading, Text } from '@/components/ui/Text';
import { AmountText, type AmountDirection } from '../AmountText';
import styles from './ConfirmEntryCard.module.scss';

export interface ConfirmEntryCardLabels {
  title: string;
  confirm: string;
  discard: string;
  /** Prefix for the quoted transcript, e.g. "You said". */
  transcript?: string;
}

export interface ConfirmEntryCardProps {
  partyName: string;
  amountPaise: number;
  direction: AmountDirection;
  /** Human label for the entry kind, e.g. "Credit given". */
  kindLabel: string;
  transcript?: string;
  note?: string;
  labels: ConfirmEntryCardLabels;
  onConfirm: () => void;
  onDiscard: () => void;
  confirming?: boolean;
  className?: string;
}

/** Shows a parsed draft entry for the owner to confirm or discard. */
export function ConfirmEntryCard({
  partyName,
  amountPaise,
  direction,
  kindLabel,
  transcript,
  note,
  labels,
  onConfirm,
  onDiscard,
  confirming = false,
  className,
}: ConfirmEntryCardProps) {
  const titleId = useId();

  return (
    <Card
      as="section"
      elevation="raised"
      padding="lg"
      aria-labelledby={titleId}
      className={className}
    >
      <Stack gap={4}>
        <Stack direction="horizontal" justify="between" align="center" gap={2}>
          <Heading level={2} size="sm" id={titleId} tone="muted">
            {labels.title}
          </Heading>
          <Badge tone={direction === 'payable' ? 'danger' : 'primary'}>{kindLabel}</Badge>
        </Stack>

        <Stack gap={1}>
          <Text variant="bodyLarge" weight="bold" truncate>
            {partyName}
          </Text>
          <AmountText paise={amountPaise} direction={direction} size="xl" />
          {note && <Text tone="muted">{note}</Text>}
        </Stack>

        {transcript && (
          <blockquote className={styles.transcript}>
            <Text variant="small" tone="muted">
              {labels.transcript && <span className={styles.prefix}>{labels.transcript}: </span>}“
              {transcript}”
            </Text>
          </blockquote>
        )}

        <div className={styles.actions}>
          <Button
            variant="secondary"
            size="lg"
            startIcon={<X aria-hidden />}
            onClick={onDiscard}
            disabled={confirming}
          >
            {labels.discard}
          </Button>
          <Button
            size="lg"
            startIcon={<Check aria-hidden />}
            onClick={onConfirm}
            loading={confirming}
          >
            {labels.confirm}
          </Button>
        </div>
      </Stack>
    </Card>
  );
}
