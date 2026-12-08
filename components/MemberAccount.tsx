'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { useMemberAuth } from '@/components/MemberAuthProvider';
import LocalizedText from '@/components/LocalizedText';
import { useSiteLanguage } from '@/lib/site-language';

interface MemberAccountProps {
  nextPath: string;
  compact?: boolean;
}

export default function MemberAccount({ nextPath, compact = false }: MemberAccountProps) {
  const { user, loading, error: authError } = useMemberAuth();
  const language = useSiteLanguage();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState('');

  const accountName =
    (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
    user?.email?.split('@')[0] ||
    (language === 'en' ? 'Learner' : 'Học viên');

  const logout = async () => {
    setLogoutError('');
    const { error } = await createClient().auth.signOut();
    if (error) {
      setLogoutError(`Không thể đăng xuất: ${error.message}`);
      return;
    }
    router.refresh();
  };

  return (
    <div className={`flex min-w-0 items-center gap-2 ${compact ? '' : 'flex-wrap'}`}>
      {loading ? (
        <span className="px-2 text-xs text-slate-500 dark:text-slate-400">
          <LocalizedText vi="Đang kiểm tra..." en="Checking..." />
        </span>
      ) : user ? (
        <>
          <span
            title={user.email ?? accountName}
            className={`max-w-36 truncate text-xs font-medium text-slate-700 dark:text-slate-200 ${
              compact ? 'hidden xl:inline' : 'inline'
            }`}
          >
            {accountName}
          </span>
          <button
            type="button"
            onClick={logout}
            aria-label={language === 'en' ? 'Sign out' : 'Đăng xuất'}
            title={language === 'en' ? 'Sign out' : 'Đăng xuất'}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 transition hover:border-rose-400 hover:text-rose-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-rose-500 dark:hover:text-rose-300"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path d="M8 3H4.5A1.5 1.5 0 0 0 3 4.5v11A1.5 1.5 0 0 0 4.5 17H8m3-3 4-4-4-4m4 4H7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {!compact && <span><LocalizedText vi="Đăng xuất" en="Sign out" /></span>}
          </button>
        </>
      ) : (
        <Link
          href={`/login?next=${encodeURIComponent(nextPath)}`}
          aria-label={language === 'en' ? 'Sign in or create an account to save progress' : 'Đăng nhập hoặc tạo tài khoản để lưu tiến độ'}
          title={language === 'en' ? 'Sign in / Save progress' : 'Đăng nhập / Lưu tiến độ'}
          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-2.5 text-xs font-semibold text-sky-800 transition hover:border-sky-500 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:border-sky-500"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 shrink-0">
            <path d="M10 10a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5ZM3.75 16.5c.6-2.35 2.85-4 6.25-4s5.65 1.65 6.25 4M15.5 5.5v5m-2.5-2.5h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span className={compact ? 'hidden 2xl:inline' : 'inline'}>
            <LocalizedText vi="Đăng nhập / Lưu tiến độ" en="Sign in / Save progress" />
          </span>
        </Link>
      )}
      {(authError || logoutError) && (
        <span
          role="alert"
          title={logoutError || authError || undefined}
          className="max-w-48 truncate text-[10px] text-rose-700 dark:text-rose-300"
        >
          {logoutError || <LocalizedText vi="Lỗi xác thực tài khoản" en="Account authentication error" />}
        </span>
      )}
    </div>
  );
}
