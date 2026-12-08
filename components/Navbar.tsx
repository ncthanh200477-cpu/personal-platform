'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import SearchModal from './SearchModal';
import MemberAccount from '@/components/MemberAccount';
import {
  getServerSiteLanguageSnapshot,
  getSiteLanguageSnapshot,
  setSiteLanguage,
  subscribeToSiteLanguage,
} from '@/lib/site-language';

interface NavbarProps {
  brandName: string;
}

type Theme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'personal-platform-theme';
const THEME_CHANGE_EVENT = 'personal-platform-theme-change';

const NAV_ITEMS = [
  { label: { vi: 'Đồ án & Dự án', en: 'Projects & Thesis' }, href: '/projects' },
  { label: { vi: 'Khóa học & Lộ trình', en: 'Courses & Roadmap' }, href: '/courses' },
  { label: { vi: 'Tài nguyên Kỹ thuật', en: 'Technical Resources' }, href: '/library' },
  { label: { vi: 'Hồ sơ & Kinh nghiệm', en: 'Profile & Experience' }, href: '/cv' },
  { label: { vi: 'Liên hệ', en: 'Contact' }, href: '/contact' },
];

const PRACTICE_LINKS = [
  { label: { vi: 'CNC & Mastercam Interactive Lab', en: 'CNC & Mastercam Interactive Lab' }, href: '/cnc-lab' },
  { label: { vi: 'English Communication Lab', en: 'English Communication Lab' }, href: '/english-lab' },
];

function subscribeToTheme(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
  };
}

function getThemeSnapshot(): Theme {
  return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
}

function getServerThemeSnapshot(): Theme {
  return 'dark';
}

export default function Navbar({ brandName }: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [coursesDropdownOpen, setCoursesDropdownOpen] = useState(false);
  const pathname = usePathname();
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const language = useSyncExternalStore(
    subscribeToSiteLanguage,
    getSiteLanguageSnapshot,
    getServerSiteLanguageSnapshot
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((previous) => !previous);
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
        setCoursesDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 text-slate-900 shadow-sm backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-[#0A192F]/90 dark:text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <Link
            href="/"
            className="shrink-0 text-base font-bold tracking-tight text-slate-900 transition hover:text-sky-600 dark:text-white dark:hover:text-sky-400"
          >
            <span className="sm:hidden">NCT</span>
            <span className="hidden sm:inline">{brandName || 'Personal Platform'}</span>
          </Link>

          <nav aria-label={language === 'vi' ? 'Điều hướng chính' : 'Main navigation'} className="hidden items-center gap-3 lg:flex xl:gap-5">
            {NAV_ITEMS.map((item) =>
              item.href === '/courses' ? (
                <div key={item.href} className="group relative">
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-slate-600 transition hover:text-sky-700 focus-visible:text-sky-700 focus-visible:outline-none dark:text-slate-300 dark:hover:text-sky-400 dark:focus-visible:text-sky-400 xl:text-sm"
                  >
                    {item.label[language]}
                    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                  <div className="invisible absolute left-0 top-full z-50 w-72 translate-y-2 pt-3 opacity-0 transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-[#0A192F]">
                      {PRACTICE_LINKS.map((practice) => (
                        <Link
                          key={practice.href}
                          href={practice.href}
                          className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-sky-700 focus-visible:bg-slate-100 focus-visible:outline-none dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-sky-300 dark:focus-visible:bg-slate-800"
                        >
                          {practice.label[language]}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap text-xs text-slate-600 transition hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-400 xl:text-sm"
                >
                  {item.label[language]}
                </Link>
              )
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <MemberAccount nextPath={pathname} compact />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={language === 'vi' ? 'Tìm kiếm' : 'Search'}
              className="flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-2.5 text-xs text-slate-700 transition hover:border-sky-500 hover:text-sky-700 dark:border-slate-700 dark:bg-[#112240]/70 dark:text-slate-300 dark:hover:border-sky-400/60 dark:hover:text-white sm:px-3"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                <circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.5" />
                <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline">{language === 'vi' ? 'Tìm kiếm' : 'Search'}</span>
              <kbd className="hidden rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSiteLanguage(language === 'vi' ? 'en' : 'vi')}
              aria-label={language === 'vi' ? 'Switch language to English' : 'Chuyển ngôn ngữ sang Tiếng Việt'}
              aria-pressed={language === 'en'}
              className="flex h-9 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-sky-500 hover:text-sky-700 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:border-sky-400/60 dark:hover:text-white"
            >
              {language === 'vi' ? 'VI / EN' : 'EN / VI'}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={language === 'vi'
                ? `Giao diện ${theme === 'dark' ? 'tối' : 'sáng'} đang bật; chuyển sang ${theme === 'dark' ? 'sáng' : 'tối'}`
                : `${theme === 'dark' ? 'Dark' : 'Light'} theme is active; switch to ${theme === 'dark' ? 'light' : 'dark'}`}
              aria-pressed={theme === 'dark'}
              className="flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-sky-500 hover:text-sky-700 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:border-sky-400/60 dark:hover:text-white"
            >
              {theme === 'dark' ? (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <circle cx="10" cy="10" r="3.25" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M10 1.75v2M10 16.25v2M18.25 10h-2M3.75 10h-2m14.08-5.83-1.42 1.42m-8.82 8.82-1.42 1.42m11.66 0-1.42-1.42m-8.82-8.82L4.17 4.17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <path d="M16.4 12.65A7.2 7.2 0 0 1 7.35 3.6a7.25 7.25 0 1 0 9.05 9.05Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
              )}
              <span>{language === 'vi' ? (theme === 'dark' ? 'Tối' : 'Sáng') : (theme === 'dark' ? 'Dark' : 'Light')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((open) => !open);
                if (mobileMenuOpen) setCoursesDropdownOpen(false);
              }}
              aria-label={language === 'vi'
                ? (mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng')
                : (mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu')}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 transition hover:border-sky-500 hover:text-sky-700 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:border-sky-400/60 dark:hover:text-white lg:hidden"
            >
              {mobileMenuOpen ? (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <nav
          id="mobile-navigation"
          aria-label={language === 'vi' ? 'Điều hướng trên điện thoại' : 'Mobile navigation'}
          className={`${mobileMenuOpen ? 'grid' : 'hidden'} gap-1 border-t border-slate-200 px-4 pb-4 pt-3 dark:border-slate-800 lg:hidden`}
        >
          {NAV_ITEMS.map((item) =>
            item.href === '/courses' ? (
              <div key={item.href} className="rounded-lg">
                <div className="flex items-center">
                  <Link
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 rounded-lg px-3 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-sky-700 dark:text-slate-200 dark:hover:bg-slate-800/70 dark:hover:text-sky-400"
                  >
                    {item.label[language]}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCoursesDropdownOpen((open) => !open)}
                    aria-label={coursesDropdownOpen ? 'Đóng menu phòng thực hành' : 'Mở menu phòng thực hành'}
                    aria-expanded={coursesDropdownOpen}
                    aria-controls="mobile-practice-links"
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className={`h-4 w-4 transition-transform ${coursesDropdownOpen ? 'rotate-180' : ''}`}
                    >
                      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
                {coursesDropdownOpen && (
                  <div id="mobile-practice-links" className="mb-2 ml-3 border-l border-sky-300 pl-3 dark:border-sky-800">
                    {PRACTICE_LINKS.map((practice) => (
                      <Link
                        key={practice.href}
                        href={practice.href}
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setCoursesDropdownOpen(false);
                        }}
                        className="block rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-sky-700 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-sky-400"
                      >
                        {practice.label[language]}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-sky-700 dark:text-slate-200 dark:hover:bg-slate-800/70 dark:hover:text-sky-400"
              >
                {item.label[language]}
              </Link>
            )
          )}
        </nav>
      </header>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
