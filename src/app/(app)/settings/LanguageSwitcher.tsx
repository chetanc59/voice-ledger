'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useTransition } from 'react';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { setLocale } from '@/i18n/actions';
import { locales, type Locale } from '@/i18n/config';

export function LanguageSwitcher({ current }: { current: Locale }) {
  const t = useTranslations('settings');
  const { show } = useToast();
  const [pending, startTransition] = useTransition();
  const announce = useRef(false);

  // Announce once the page has re-rendered with the new locale, so the message is in that language.
  useEffect(() => {
    if (!announce.current) return;
    announce.current = false;
    show({ message: t('languageSaved'), tone: 'success' });
  }, [current, show, t]);

  return (
    <Select
      label={t('language')}
      hint={t('languageHint')}
      value={current}
      disabled={pending}
      aria-busy={pending || undefined}
      options={locales.map((locale) => ({ value: locale, label: t(`languages.${locale}`) }))}
      onChange={(event) => {
        const next = event.target.value;
        startTransition(async () => {
          announce.current = true;
          await setLocale(next);
        });
      }}
    />
  );
}
