'use client';

import { useEffect } from 'react';
import MemberAuthForm from '@/components/MemberAuthForm';

interface MemberAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
  title?: string;
}

export default function MemberAuthModal({
  isOpen,
  onClose,
  onAuthenticated,
  title = 'Đăng nhập để tải tài liệu',
}: MemberAuthModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-auth-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-[#0A192F] sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
              MEMBER ACCESS
            </p>
            <h2 id="member-auth-title" className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {title}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Đăng nhập hoặc tạo tài khoản miễn phí để lưu tiến độ học tập.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            ×
          </button>
        </div>
        <MemberAuthForm onAuthenticated={onAuthenticated} />
      </section>
    </div>
  );
}
