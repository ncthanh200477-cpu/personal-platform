'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { isOfficialAdmin } from '@/lib/auth';
import LocalizedText from '@/components/LocalizedText';
import { useSiteLanguage } from '@/lib/site-language';

interface MemberAuthFormProps {
  nextPath?: string;
  onAuthenticated?: () => void;
}

function getSafeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/courses';
  }
  return value;
}

function getPostLoginPath(value: string | null | undefined, email: string | undefined) {
  const nextPath = getSafeNextPath(value);
  const pathname = new URL(nextPath, window.location.origin).pathname;
  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/');
  if (!isAdminPath) return nextPath;

  return isOfficialAdmin(email) ? '/admin' : '/cnc-lab';
}

export default function MemberAuthForm({
  nextPath,
  onAuthenticated,
}: MemberAuthFormProps) {
  const router = useRouter();
  const language = useSiteLanguage();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const completeAuthentication = (userEmail: string | undefined) => {
    if (onAuthenticated) {
      onAuthenticated();
      return;
    }

    const requestedPath =
      nextPath ?? new URLSearchParams(window.location.search).get('next');
    const destination = getPostLoginPath(requestedPath, userEmail);
    if (destination === '/admin') {
      window.location.href = '/admin';
      return;
    }

    router.replace(destination);
    router.refresh();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const supabase = createClient();
      const result =
        mode === 'sign-in'
          ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
          : await supabase.auth.signUp({ email: email.trim(), password });

      if (result.error) {
        const invalidCredentials =
          result.error.code === 'invalid_credentials' ||
          result.error.message.toLowerCase().includes('invalid login credentials');
        setError(
          mode === 'sign-in' && invalidCredentials
            ? language === 'en'
              ? 'Email or password is incorrect.'
              : 'Email hoặc mật khẩu không chính xác.'
            : result.error.message
        );
        return;
      }

      if (mode === 'sign-up' && !result.data.session) {
        setMessage(language === 'en'
          ? 'Your account has been created. Check your email to confirm it before signing in.'
          : 'Tài khoản đã được tạo. Hãy kiểm tra email để xác nhận trước khi đăng nhập.');
        return;
      }

      if (!result.data.user) {
        setError(language === 'en'
          ? 'Supabase did not return account information after authentication.'
          : 'Supabase không trả về thông tin tài khoản sau khi xác thực.');
        return;
      }

      completeAuthentication(result.data.user.email);
    } catch (authError) {
      setError(
        authError instanceof Error
          ? language === 'en'
            ? `Authentication failed: ${authError.message}`
            : `Không thể xác thực: ${authError.message}`
          : language === 'en'
            ? 'Authentication failed. Please try again.'
            : 'Không thể xác thực. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => {
            setMode('sign-in');
            setError('');
            setMessage('');
          }}
          aria-pressed={mode === 'sign-in'}
          className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition ${
            mode === 'sign-in'
              ? 'bg-white text-sky-800 shadow-sm dark:bg-slate-800 dark:text-sky-300'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <LocalizedText vi="Đăng nhập" en="Sign in" />
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('sign-up');
            setError('');
            setMessage('');
          }}
          aria-pressed={mode === 'sign-up'}
          className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition ${
            mode === 'sign-up'
              ? 'bg-white text-sky-800 shadow-sm dark:bg-slate-800 dark:text-sky-300'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <LocalizedText vi="Tạo tài khoản" en="Create account" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="member-email" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Email
          </label>
          <input
            id="member-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <div>
          <label htmlFor="member-password" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
            <LocalizedText vi="Mật khẩu" en="Password" />
          </label>
          <input
            id="member-password"
            type="password"
            autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
            minLength={6}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-wait disabled:opacity-60"
        >
          {loading
            ? <LocalizedText vi="Đang xử lý..." en="Processing..." />
            : mode === 'sign-in'
              ? <LocalizedText vi="Đăng nhập và lưu tiến độ" en="Sign in & save progress" />
              : <LocalizedText vi="Đăng ký miễn phí" en="Create a free account" />}
        </button>
        {error && (
          <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}
