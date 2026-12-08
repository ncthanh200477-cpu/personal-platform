'use client';

import { useSyncExternalStore } from 'react';

export type SiteLanguage = 'vi' | 'en';

const LANGUAGE_STORAGE_KEY = 'personal-platform-language';
const LANGUAGE_CHANGE_EVENT = 'personal-platform-language-change';

function isSiteLanguage(value: string | null): value is SiteLanguage {
  return value === 'vi' || value === 'en';
}

export function subscribeToSiteLanguage(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(LANGUAGE_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(LANGUAGE_CHANGE_EVENT, onStoreChange);
  };
}

export function getSiteLanguageSnapshot(): SiteLanguage {
  const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (isSiteLanguage(savedLanguage)) return savedLanguage;

  const cookieLanguage = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('site-language='))
    ?.split('=')[1];

  const savedCookieLanguage = cookieLanguage ?? null;
  return isSiteLanguage(savedCookieLanguage) ? savedCookieLanguage : 'vi';
}

export function getServerSiteLanguageSnapshot(): SiteLanguage {
  return 'vi';
}

export function setSiteLanguage(language: SiteLanguage) {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  document.cookie = `site-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
  document.documentElement.lang = language;
  window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
}

export function useSiteLanguage() {
  return useSyncExternalStore(
    subscribeToSiteLanguage,
    getSiteLanguageSnapshot,
    getServerSiteLanguageSnapshot
  );
}
