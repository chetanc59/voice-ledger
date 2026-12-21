'use client';

import { isAppError, type MeDto } from '@voice-ledger/shared';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { api } from '@/lib/api-client';
import { CreateShopForm } from './CreateShopForm';
import styles from './session.module.scss';

type SessionState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; me: MeDto & { shop: NonNullable<MeDto['shop']> } }
  | { status: 'needs-shop'; me: MeDto };

const SessionContext = createContext<MeDto | null>(null);

/** The signed-in user and shop. Only usable inside the (app) routes. */
export function useSession(): MeDto {
  const me = useContext(SessionContext);
  if (!me) throw new Error('useSession must be used inside <SessionGate>');
  return me;
}

/**
 * Protects the (app) routes. Calls GET /api/me (the API client refreshes the access token from
 * the httpOnly cookie first). 401 -> redirect to /login?next=…; no shop yet -> create-shop form.
 * The check runs in the browser because the refresh cookie is scoped to Path=/api/auth and
 * the access token lives only in memory.
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const t = useTranslations('session');
  const router = useRouter();
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  const load = useCallback(() => {
    let cancelled = false;
    api.me().then(
      (me) => {
        if (cancelled) return;
        setState(
          me.shop
            ? { status: 'ready', me: { ...me, shop: me.shop } }
            : { status: 'needs-shop', me },
        );
      },
      (error: unknown) => {
        if (cancelled) return;
        if (isAppError(error) && error.status === 401) {
          const here = `${window.location.pathname}${window.location.search}`;
          router.replace(`/login?next=${encodeURIComponent(here)}`);
        } else {
          setState({ status: 'error' });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => load(), [load]);

  if (state.status === 'loading') {
    return (
      <div className={styles.center}>
        <Spinner size="lg" label={t('checking')} />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <Container className={styles.center}>
        <EmptyState
          title={t('loadFailedTitle')}
          description={t('loadFailedDescription')}
          action={
            <Button
              onClick={() => {
                setState({ status: 'loading' });
                load();
              }}
            >
              {t('retry')}
            </Button>
          }
        />
      </Container>
    );
  }

  if (state.status === 'needs-shop') {
    return (
      <Container className={styles.center}>
        <CreateShopForm
          onCreated={(shop) => setState({ status: 'ready', me: { ...state.me, shop } })}
        />
      </Container>
    );
  }

  return <SessionContext.Provider value={state.me}>{children}</SessionContext.Provider>;
}
