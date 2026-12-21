'use client';

/* Dev-only showcase. Labels here are fixtures for visual checks, not product copy. */

import { Bell, Inbox, Plus, Settings, Trash2, Users, House } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { AmountText } from '@/components/domain/AmountText';
import { BalanceSummary } from '@/components/domain/BalanceSummary';
import { ConfirmEntryCard } from '@/components/domain/ConfirmEntryCard';
import { MicButton, type MicState } from '@/components/domain/MicButton';
import { PartyListItem } from '@/components/domain/PartyListItem';
import { BottomNav } from '@/components/layout/BottomNav';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { Stack } from '@/components/ui/Stack';
import { Heading, Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { VisuallyHidden } from '@/components/ui/VisuallyHidden';
import styles from './showcase.module.scss';

const MIC_LABELS: Record<MicState, string> = {
  idle: 'Tap and speak',
  recording: 'Listening… tap to stop',
  processing: 'Understanding…',
  error: 'Could not hear that',
};

const SWATCHES = [
  'primary-50',
  'primary-100',
  'primary-500',
  'primary-600',
  'primary-700',
  'accent-500',
  'receivable',
  'payable',
  'success',
  'warning',
  'danger',
  'info',
  'neutral-0',
  'neutral-50',
  'neutral-100',
  'neutral-200',
  'neutral-300',
  'neutral-500',
  'neutral-700',
  'neutral-900',
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section} aria-label={title}>
      <Heading level={2} size="sm">
        {title}
      </Heading>
      {children}
    </section>
  );
}

export function Showcase() {
  const { show } = useToast();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <PageHeader
        title="UI showcase"
        subtitle="Dev only · every component and variant"
        back={{ href: '/', label: 'Back' }}
        actions={<IconButton label="Notifications" icon={<Bell />} />}
      />
      <Container as="main" className={styles.page}>
        <Section title="Colour tokens">
          <div className={styles.swatches}>
            {SWATCHES.map((name) => (
              <div key={name} className={styles.swatch}>
                <span className={styles.chip} style={{ background: `var(--color-${name})` }} />
                <code>{name}</code>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Text">
          <Heading level={3} size="xl">
            Heading xl
          </Heading>
          <Heading level={3} size="lg">
            Heading lg
          </Heading>
          <Heading level={3} size="md">
            Heading md
          </Heading>
          <Heading level={3} size="sm">
            Heading sm · हिसाब किताब
          </Heading>
          <Text variant="bodyLarge">Body large · रमेश को 500 का माल उधार दिया</Text>
          <Text>Body · Ramesh ko 500 ka maal udhaar diya</Text>
          <Text variant="small" tone="muted">
            Small muted
          </Text>
          <Text variant="caption" tone="subtle">
            Caption subtle
          </Text>
          <Stack direction="horizontal" gap={3} wrap>
            {(['primary', 'success', 'danger'] as const).map((tone) => (
              <Text key={tone} as="span" tone={tone} weight="bold">
                {tone}
              </Text>
            ))}
          </Stack>
          <Text truncate>
            Truncated text that is far too long to fit in a 360px wide phone screen at all
          </Text>
          <Text>
            Visually hidden text follows:
            <VisuallyHidden>only for screen readers</VisuallyHidden>
          </Text>
        </Section>

        <Section title="Button">
          {(['primary', 'secondary', 'ghost', 'danger'] as const).map((variant) => (
            <Stack key={variant} direction="horizontal" gap={2} wrap align="center">
              <Button variant={variant}>{variant}</Button>
              <Button variant={variant} size="lg">
                {variant} lg
              </Button>
              <Button variant={variant} loading>
                loading
              </Button>
              <Button variant={variant} disabled>
                disabled
              </Button>
            </Stack>
          ))}
          <Button fullWidth size="lg" startIcon={<Plus aria-hidden />}>
            Full width with icon
          </Button>
        </Section>

        <Section title="IconButton">
          <Stack direction="horizontal" gap={2} align="center">
            <IconButton label="Ghost" icon={<Settings />} />
            <IconButton label="Secondary" icon={<Users />} variant="secondary" />
            <IconButton label="Primary" icon={<Plus />} variant="primary" />
            <IconButton label="Large" icon={<Plus />} variant="primary" size="lg" />
            <IconButton label="Disabled" icon={<Trash2 />} disabled />
          </Stack>
        </Section>

        <Section title="Input and Select">
          <Input label="Party name" placeholder="Ramesh" hint="As you call them in the shop" />
          <Input label="Amount (₹)" inputMode="decimal" size="lg" defaultValue="1,25,000.50" />
          <Input label="Phone" error="Enter a 10 digit mobile number" defaultValue="98765" />
          <Input label="Disabled" disabled defaultValue="Read only" />
          <Select
            label="Language"
            options={[
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'हिन्दी' },
            ]}
            defaultValue="hi"
            hint="Native select works best on low-end phones"
          />
          <Select
            label="With error"
            options={[{ value: 'a', label: 'Option' }]}
            placeholder="Choose"
            defaultValue=""
            error="Required"
          />
        </Section>

        <Section title="Card">
          <Card>Flat · padding md</Card>
          <Card elevation="raised" padding="lg">
            Raised · padding lg
          </Card>
          <Card tone="muted" padding="sm">
            Muted · padding sm
          </Card>
          <Card tone="primary">Primary tone</Card>
        </Section>

        <Section title="Badge">
          <Stack direction="horizontal" gap={2} wrap>
            {(['neutral', 'primary', 'success', 'warning', 'danger', 'info'] as const).map(
              (tone) => (
                <Badge key={tone} tone={tone}>
                  {tone}
                </Badge>
              ),
            )}
          </Stack>
        </Section>

        <Section title="Spinner and Skeleton">
          <Stack direction="horizontal" gap={4} align="center">
            <Spinner size="sm" />
            <Spinner />
            <Spinner size="lg" label="Loading" />
          </Stack>
          <Stack gap={2}>
            <Skeleton width="60%" />
            <Skeleton />
            <Stack direction="horizontal" gap={3} align="center">
              <Skeleton shape="circle" />
              <Skeleton shape="rect" />
            </Stack>
          </Stack>
        </Section>

        <Section title="Modal and Toast">
          <Stack direction="horizontal" gap={2} wrap>
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Button
              variant="secondary"
              onClick={() => show({ message: 'Entry saved', tone: 'success' })}
            >
              Success toast
            </Button>
            <Button variant="secondary" onClick={() => show({ message: 'Just so you know' })}>
              Info toast
            </Button>
            <Button
              variant="danger"
              onClick={() => show({ message: 'Could not save', tone: 'danger' })}
            >
              Error toast
            </Button>
          </Stack>
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Delete entry?"
            description="Entries are append-only; this adds a reversing entry."
            closeLabel="Close"
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="danger" onClick={() => setModalOpen(false)}>
                  Reverse entry
                </Button>
              </>
            }
          >
            <Input label="Reason" placeholder="Optional" />
          </Modal>
        </Section>

        <Section title="EmptyState">
          <Card>
            <EmptyState
              icon={<Inbox />}
              headingLevel={3}
              title="No entries yet"
              description="Say “Ramesh ko 500 ka maal udhaar diya”."
              action={<Button>Add manually</Button>}
            />
          </Card>
        </Section>

        <Section title="MicButton">
          <Stack direction="horizontal" gap={6} wrap justify="center">
            {(Object.keys(MIC_LABELS) as MicState[]).map((state) => (
              <MicButton key={state} state={state} labels={MIC_LABELS} />
            ))}
            <MicButton size="md" labels={MIC_LABELS} hideCaption />
          </Stack>
        </Section>

        <Section title="AmountText">
          <Stack gap={2}>
            <AmountText
              paise={12_500_050}
              direction="receivable"
              size="xl"
              srLabel="You will get"
            />
            <AmountText paise={99} direction="payable" size="lg" srLabel="You will give" />
            <AmountText paise={10_000_000} />
            <AmountText paise={0} size="sm" paiseDisplay="always" />
          </Stack>
        </Section>

        <Section title="BalanceSummary">
          <BalanceSummary
            receivablePaise={12_500_050}
            payablePaise={3_45_000}
            labels={{ title: 'Balance', receivable: 'You will get', payable: 'You will give' }}
          />
        </Section>

        <Section title="ConfirmEntryCard">
          <ConfirmEntryCard
            partyName="Ramesh Kirana"
            amountPaise={50_000}
            direction="receivable"
            kindLabel="Credit given"
            transcript="Ramesh ko 500 ka maal udhaar diya"
            labels={{
              title: 'Check entry',
              confirm: 'Confirm',
              discard: 'Discard',
              transcript: 'You said',
            }}
            onConfirm={() => show({ message: 'Confirmed', tone: 'success' })}
            onDiscard={() => show({ message: 'Discarded' })}
          />
          <ConfirmEntryCard
            partyName="सीता सप्लायर्स"
            amountPaise={1_25_000_00}
            direction="payable"
            kindLabel="Credit taken"
            note="Rice, 10 bags"
            labels={{ title: 'Check entry', confirm: 'Confirm', discard: 'Discard' }}
            onConfirm={() => {}}
            onDiscard={() => {}}
            confirming
          />
        </Section>

        <Section title="PartyListItem">
          <ul className={styles.list}>
            <PartyListItem
              name="Ramesh Kirana"
              href="/parties/demo-1"
              balancePaise={125_000}
              direction="receivable"
              subtitle="Last entry 2 days ago"
              balanceLabel="You will get"
            />
            <PartyListItem
              name="सीता सप्लायर्स"
              href="/parties/demo-2"
              balancePaise={9_87_654_32}
              direction="payable"
              subtitle="Yesterday"
              balanceLabel="You will give"
            />
            <PartyListItem
              name="Settled customer"
              href="/parties/demo-3"
              balancePaise={0}
              direction="neutral"
            />
          </ul>
        </Section>

        <Section title="BottomNav">
          <div className={styles.navPreview}>
            <BottomNav
              label="Preview"
              items={[
                { href: '/dev/ui', label: 'Home', icon: <House /> },
                { href: '/parties', label: 'Parties', icon: <Users /> },
                { href: '/settings', label: 'Settings', icon: <Settings /> },
              ]}
            />
          </div>
        </Section>
      </Container>
    </>
  );
}
