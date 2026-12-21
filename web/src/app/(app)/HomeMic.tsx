'use client';

import { useTranslations } from 'next-intl';
import { MicButton } from '@/components/domain/MicButton';
import { useToast } from '@/components/ui/Toast';

/** Placeholder: the mic only explains that voice entry is coming. */
export function HomeMic() {
  const t = useTranslations('home');
  const { show } = useToast();

  return (
    <MicButton
      labels={{
        idle: t('micIdle'),
        recording: t('micRecording'),
        processing: t('micProcessing'),
        error: t('micError'),
      }}
      onClick={() => show({ message: t('voiceComingSoon') })}
    />
  );
}
