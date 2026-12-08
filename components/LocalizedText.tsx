'use client';

import { useSyncExternalStore } from 'react';
import {
  getServerSiteLanguageSnapshot,
  getSiteLanguageSnapshot,
  subscribeToSiteLanguage,
} from '@/lib/site-language';

export default function LocalizedText({
  vi,
  en,
}: {
  vi: string;
  en: string;
}) {
  const language = useSyncExternalStore(
    subscribeToSiteLanguage,
    getSiteLanguageSnapshot,
    getServerSiteLanguageSnapshot
  );

  return <>{language === 'en' ? en : vi}</>;
}
